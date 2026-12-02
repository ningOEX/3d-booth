import type {
  PerspectiveCamera,
  WebGLRenderer,
  DirectionalLight,
  Texture,
  BufferGeometry,
  Material,
} from 'three'
import {
  Scene,
  Mesh,
  Color,
  PlaneGeometry,
  ShadowMaterial,
  TextureLoader,
  SRGBColorSpace,
  PMREMGenerator,
  CanvasTexture,
  MeshBasicMaterial,
  GridHelper,
  ShaderMaterial,
  DoubleSide,
  LineSegments,
} from 'three'
import {
  createRenderer,
  createCamera,
  createOrbitControls,
  createVisibilityPause,
} from '@/utils/performance'

/**
 * 场景管理器 — 统一管理场景/相机/渲染器/渲染循环
 * 分层架构的核心调度层，所有 3D 对象通过 addObject/removeObject 注册
 */
export class SceneManager {
  readonly scene: Scene
  readonly camera: PerspectiveCamera
  readonly renderer: WebGLRenderer
  readonly controls: ReturnType<typeof createOrbitControls>

  private canvas: HTMLCanvasElement
  private isRunning = { value: true }
  private animationId: number | null = null
  private disposers: Array<() => void> = []
  /** resize 防抖定时器 */
  private resizeTimer: number | null = null
  /** 自动旋转恢复定时器（pointerup 后 5s 触发） */
  private autoRotateTimer: number | null = null
  /** 是否由 visibilitychange 暂停（恢复时需要重启 autoRotate） */
  private autoRotatePausedByVisibility = false

  /** 底部透明黑方板 — 可按展品控制显隐 */
  readonly basePlate: Mesh
  /** 阴影接收地面（ShadowMaterial）— 默认隐藏，castShadow 展品才开启 */
  readonly shadowGround: Mesh
  /** 主光引用 — 由 Lighting.setupLighting 赋值 */
  keyLight: DirectionalLight | null = null
  /** 星空 PMREM 纹理 — 懒加载，setBackground('starfield') 切换时用 */
  starfieldPMREM: Texture | null = null
  /** 星空加载中 Promise — 多次调用复用同一次加载，不重复发请求 */
  private starfieldLoadPromise: Promise<void> | null = null
  /** 默认 RoomEnvironment PMREM — Lighting.setupLighting 赋值 */
  defaultEnvPMREM: Texture | null = null
  /** RoomEnvironment 基准 scale — STRENGTH 控件 × 此值 = 实际 PMREM scale */
  defaultEnvScale = 0.2

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    this.scene = new Scene()
    this.scene.background = new Color(0x262a33)

    // —— 1. 底部柔和方形投影（取代实体黑方板）——
    this.basePlate = createSoftSquareShadow(2)
    this.scene.add(this.basePlate)

    // —— 2. 单层均匀网格 —— 中心亮向外渐淡，尺寸缩小 50%（20×20）
    const grid = createDistanceFadingGrid({
      size: 10,
      segments: 10,
      centerColor: 0x0ea5b7,
      edgeColor: 0x164e63,
      maxAlpha: 0.22,
      minAlpha: 0.02,
      falloff: 1.8,
    })
    grid.position.y = -0.02
    this.scene.add(grid)

    // —— 3. 阴影接收地面（给 castShadow 模型投射影子用）——
    // ShadowMaterial 透明材质，只渲染阴影贴图不显示自身；默认隐藏
    const shadowPlaneGeo = new PlaneGeometry(30, 30)
    const shadowPlaneMat = new ShadowMaterial({ opacity: 0.45 })
    this.shadowGround = new Mesh(shadowPlaneGeo, shadowPlaneMat)
    this.shadowGround.rotation.x = -Math.PI / 2
    this.shadowGround.position.y = -0.025
    this.shadowGround.receiveShadow = true
    this.shadowGround.visible = false // 默认关，castShadow 展品才开
    this.scene.add(this.shadowGround)

    this.camera = createCamera(canvas.clientWidth / canvas.clientHeight)
    this.renderer = createRenderer(canvas)
    this.controls = createOrbitControls(this.camera, canvas)

    // —— 自动旋转 —— 默认开启，缓慢舒适（speed=0.5 → 约 80s 转一圈）
    this.controls.autoRotate = true
    this.controls.autoRotateSpeed = 0.5

    // —— 用户交互检测（仅监听 canvas，避免 UI 按钮点击误触发暂停）——
    const pauseAndClearTimer = () => {
      if (this.autoRotateTimer !== null) {
        window.clearTimeout(this.autoRotateTimer)
        this.autoRotateTimer = null
      }
      this.controls.autoRotate = false
    }
    const scheduleResume = () => {
      pauseAndClearTimer()
      this.autoRotateTimer = window.setTimeout(() => {
        if (!this.autoRotatePausedByVisibility) {
          this.controls.autoRotate = true
        }
        this.autoRotateTimer = null
      }, 5000)
    }
    // 用户开始操作 → 立即暂停
    const onPointerDown = () => pauseAndClearTimer()
    const onWheel = () => pauseAndClearTimer()
    // 用户松开 → 5 秒后恢复
    const onPointerUp = () => scheduleResume()

    canvas.addEventListener('pointerdown', onPointerDown)
    canvas.addEventListener('pointerup', onPointerUp)
    canvas.addEventListener('wheel', onWheel, { passive: true })

    // —— visibility 联动：页面不可见时暂停 autoRotate 省 GPU ——
    const onVisibilityChange = () => {
      if (document.hidden) {
        if (this.controls.autoRotate) {
          this.autoRotatePausedByVisibility = true
          this.controls.autoRotate = false
        }
        // 清掉待触发的 5s 恢复定时器
        if (this.autoRotateTimer !== null) {
          window.clearTimeout(this.autoRotateTimer)
          this.autoRotateTimer = null
        }
      } else if (this.autoRotatePausedByVisibility) {
        this.autoRotatePausedByVisibility = false
        // 回到可见态后重新开启自动旋转（不需要再等 5s）
        this.controls.autoRotate = true
      }
    }
    document.addEventListener('visibilitychange', onVisibilityChange)

    this.disposers.push(() => {
      canvas.removeEventListener('pointerdown', onPointerDown)
      canvas.removeEventListener('pointerup', onPointerUp)
      canvas.removeEventListener('wheel', onWheel)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      if (this.autoRotateTimer !== null) {
        window.clearTimeout(this.autoRotateTimer)
        this.autoRotateTimer = null
      }
    })

    // 性能：页面不可见暂停渲染
    const stopVisibility = createVisibilityPause(this.isRunning)
    this.disposers.push(stopVisibility)

    // 容器尺寸变化 —— ResizeObserver 监听 canvas 本身
    // 侧边栏收起/展开时 booth-stage 宽度变化，但 window.resize 不触发
    // ResizeObserver 能捕获这种"非 window 级"的容器尺寸变化
    const onResize = () => {
      if (this.resizeTimer !== null) window.clearTimeout(this.resizeTimer)
      this.resizeTimer = window.setTimeout(() => this.handleResize(), 80)
    }
    window.addEventListener('resize', onResize)

    const ro = new ResizeObserver(onResize)
    ro.observe(canvas)

    this.disposers.push(() => {
      window.removeEventListener('resize', onResize)
      ro.disconnect()
      if (this.resizeTimer !== null) window.clearTimeout(this.resizeTimer)
    })

    this.start()
  }

  private handleResize(): void {
    const w = this.canvas.clientWidth
    const h = this.canvas.clientHeight
    if (w === 0 || h === 0) return
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(w, h, false)
  }

  private start(): void {
    const tick = () => {
      this.animationId = requestAnimationFrame(tick)
      // visibility change 暂停整个帧循环（controls.update 也耗 CPU）
      if (!this.isRunning.value) return
      this.controls.update()
      this.renderer.render(this.scene, this.camera)
    }
    tick()
  }

  stop(): void {
    if (this.animationId !== null) {
      cancelAnimationFrame(this.animationId)
      this.animationId = null
    }
  }

  /** 背景主题 — 4 种纯色预设 + 星空 */
  private static readonly BG_PRESETS = {
    white: 0xf5f5f5,
    black: 0x0a0a0a,
    gray: 0x52525b,
    darkgray: 0x262a33,
  } as const

  /** 星空图 — 用 BASE_URL 适配开发（/）/ 生产（/3d/）子路径 */
  private static readonly STARFIELD_URL = `${import.meta.env.BASE_URL}env/a_beautiful__detailed_starfield.png`

  setBackground(theme: keyof typeof SceneManager.BG_PRESETS | 'starfield'): void {
    if (theme === 'starfield') {
      if (this.starfieldPMREM) {
        this.scene.background = this.starfieldPMREM
        // 注意：不修改 scene.environment — 始终用 RoomEnvironment 保持亮度一致
      } else {
        void this.loadStarfield()
      }
      return
    }
    const color = SceneManager.BG_PRESETS[theme]
    if (color == null) return
    this.scene.background = new Color(color)
  }

  /**
   * 按需懒加载星空 Panorama → PMREM
   * — 并发调用复用同一次加载（starfieldLoadPromise），不重复发请求
   * — 用户切换模型时后台 XHR 不受影响
   * — 通过 onProgress 回调向上层派发进度
   */
  async loadStarfield(onProgress?: (pct: number) => void): Promise<void> {
    // 缓存命中 — 直接切，不触发加载
    if (this.starfieldPMREM) {
      this.scene.background = this.starfieldPMREM
      onProgress?.(100)
      return
    }

    // 已有进行中的加载 — 挂到它上面等结果（进度回调也会收到通知）
    if (this.starfieldLoadPromise) {
      // 加一个 onProgress 桥接 — 原加载的进度回调已经在走了，
      // 新挂进来的不打断它，只等它完成
      return this.starfieldLoadPromise
    }

    // 首次发起加载 — 存 promise 防止并发重复
    this.starfieldLoadPromise = (async () => {
      try {
        onProgress?.(0)
        const tex = await new Promise<Texture>((resolve, reject) => {
          const loader = new TextureLoader()
          loader.load(
            SceneManager.STARFIELD_URL,
            resolve,
            (evt) => {
              if (evt.total > 0) {
                onProgress?.((evt.loaded / evt.total) * 100)
              } else {
                onProgress?.(Math.min(90, (evt.loaded as number) / 1024))
              }
            },
            reject,
          )
        })
        onProgress?.(95)
        tex.colorSpace = SRGBColorSpace
        const pmrem = new PMREMGenerator(this.renderer).fromEquirectangular(tex)
        tex.dispose()
        this.starfieldPMREM = pmrem.texture
        this.scene.background = pmrem.texture
        onProgress?.(100)
      } catch (err) {
        console.warn('[SceneManager] starfield 加载失败，回退到 darkgray', err)
        this.setBackground('darkgray')
        onProgress?.(-1)
      } finally {
        this.starfieldLoadPromise = null
      }
    })()

    return this.starfieldLoadPromise
  }

  dispose(): void {
    this.stop()
    this.disposers.forEach((d) => d())
    this.disposers = []
    this.controls.dispose()
    this.renderer.dispose()
    this.scene.traverse((obj) => {
      if ((obj as Mesh).geometry) (obj as Mesh).geometry.dispose()
      const mat = (obj as Mesh).material
      if (mat) {
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose())
        else mat.dispose()
      }
    })
  }
}

/**
 * 生成柔和方形投影 — 纯外轮廓虚影
 * 没有实体中心感，只有四周边缘的柔化投影，像灯光投在地面的 drop shadow
 */
function createSoftSquareShadow(size: number): Mesh {
  const TEX_SIZE = 256
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = TEX_SIZE
  const ctx = canvas.getContext('2d')!
  ctx.clearRect(0, 0, TEX_SIZE, TEX_SIZE)

  const c = TEX_SIZE / 2
  const half = TEX_SIZE * 0.34 // 方块半宽（略大）
  const r = TEX_SIZE * 0.05 // 圆角

  // 外层：超大 shadowBlur 制造"外扩虚影"
  ctx.save()
  ctx.shadowColor = 'rgba(0,0,0,1)'
  ctx.shadowBlur = TEX_SIZE * 0.3
  ctx.shadowOffsetX = 0
  ctx.shadowOffsetY = TEX_SIZE * 0.04
  ctx.fillStyle = 'rgba(0,0,0,0.15)'
  roundRect(ctx, c - half, c - half, half * 2, half * 2, r)
  ctx.fill()
  ctx.restore()

  // 内层：中等 blur 补一点核心暗度（但不填实，保持"影子"感）
  ctx.save()
  ctx.shadowColor = 'rgba(0,0,0,0.9)'
  ctx.shadowBlur = TEX_SIZE * 0.12
  ctx.fillStyle = 'rgba(0,0,0,0.20)'
  roundRect(ctx, c - half, c - half, half * 2, half * 2, r)
  ctx.fill()
  ctx.restore()

  // 中心 radial gradient 反向"洗掉" — 让投影只有外沿有黑影，中心几乎透明
  const wash = ctx.createRadialGradient(c, c, 0, c, c, half * 1.0)
  wash.addColorStop(0, 'rgba(0,0,0,-0.25)') // 中心反向减暗（Canvas 不支持负，近似用透明叠）
  wash.addColorStop(0.65, 'rgba(0,0,0,0)')
  wash.addColorStop(1.0, 'rgba(0,0,0,0)')
  ctx.globalCompositeOperation = 'destination-out'
  ctx.fillStyle = wash
  ctx.fillRect(0, 0, TEX_SIZE, TEX_SIZE)
  ctx.globalCompositeOperation = 'source-over'

  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.needsUpdate = true

  const geo = new PlaneGeometry(size, size)
  const mat = new MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
  })
  const mesh = new Mesh(geo, mat)
  mesh.rotation.x = -Math.PI / 2
  mesh.position.y = -0.02
  mesh.renderOrder = -1
  return mesh
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

// ————————————————————————————————————————————————————
// 距离衰减网格 — ShaderMaterial 按距离中心做 alpha 渐变
// ————————————————————————————————————————————————————
interface GridFadeOptions {
  size: number
  segments: number
  centerColor: number
  edgeColor: number
  maxAlpha: number
  minAlpha: number
  falloff: number // 1=线性, 2=二次, >2=更柔和衰减
}

function createDistanceFadingGrid(opts: GridFadeOptions): LineSegments {
  // 创建标准 GridHelper geometry
  const helper = new GridHelper(opts.size, opts.segments)
  const geometry = helper.geometry as BufferGeometry

  const material = new ShaderMaterial({
    uniforms: {
      uMaxDist: { value: opts.size / 2 },
      uCenterCol: { value: new Color(opts.centerColor) },
      uEdgeCol: { value: new Color(opts.edgeColor) },
      uMaxAlpha: { value: opts.maxAlpha },
      uMinAlpha: { value: opts.minAlpha },
      uFalloff: { value: opts.falloff },
    },
    vertexShader: /* glsl */ `
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;   // GridHelper 顶点就在 y=0 平面，直接用 position.xz 算距离
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uMaxDist;
      uniform vec3  uCenterCol;
      uniform vec3  uEdgeCol;
      uniform float uMaxAlpha;
      uniform float uMinAlpha;
      uniform float uFalloff;
      varying vec3 vLocalPos;
      void main() {
        float d = length(vLocalPos.xz);               // 距原点距离
        float t = clamp(d / uMaxDist, 0.0, 1.0);      // 0 = 中心, 1 = 边缘
        float fall = pow(t, uFalloff);                // 曲线衰减
        float alpha = mix(uMaxAlpha, uMinAlpha, fall);
        vec3  col   = mix(uCenterCol, uEdgeCol, t);
        gl_FragColor = vec4(col, alpha);
        if (alpha < 0.001) discard;                   // 边缘完全透明时跳过着色
      }
    `,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
  })

  // 释放 GridHelper 自带的 LineBasicMaterial
  ;(helper.material as Material).dispose()

  const line = new LineSegments(geometry, material)
  line.frustumCulled = false // 网格很大，不做视锥剔除避免闪烁
  return line
}
