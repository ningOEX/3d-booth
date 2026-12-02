import type { Camera } from 'three'
import {
  WebGLRenderer,
  PCFSoftShadowMap,
  SRGBColorSpace,
  ACESFilmicToneMapping,
  PerspectiveCamera,
} from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

/**
 * 性能工具 — 像素比上限 + 页面可见性暂停渲染
 * 经验优化点：像素比上限防止高分屏 GPU 过载，visibilitychange 暂停无效渲染
 */
export function createRenderer(canvas: HTMLCanvasElement): WebGLRenderer {
  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false)
  renderer.shadowMap.type = PCFSoftShadowMap
  renderer.shadowMap.enabled = false // 默认关，castShadow 展品加载时按需开启
  renderer.outputColorSpace = SRGBColorSpace
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.3
  return renderer
}

export function createCamera(aspect: number): PerspectiveCamera {
  const camera = new PerspectiveCamera(45, aspect, 0.1, 1000)
  camera.position.set(0, 1.5, 4)
  camera.lookAt(0, 0.5, 0)
  return camera
}

export function createOrbitControls(camera: Camera, domElement: HTMLElement): OrbitControls {
  const controls = new OrbitControls(camera, domElement)
  controls.enableDamping = true
  controls.dampingFactor = 0.08
  controls.enablePan = false
  controls.minDistance = 1
  controls.maxDistance = 20
  controls.minPolarAngle = 0 // 允许看正上方
  controls.maxPolarAngle = Math.PI // 允许看正下方 → XYZ 三轴 360°
  controls.enableRotate = true
  controls.target.set(0, 0.5, 0)
  return controls
}

/** 页面不可见时暂停渲染循环，避免无效 GPU 消耗 */
export function createVisibilityPause(isRunning: { value: boolean }): () => void {
  const onVisibilityChange = () => {
    isRunning.value = !document.hidden
  }
  document.addEventListener('visibilitychange', onVisibilityChange)
  return () => document.removeEventListener('visibilitychange', onVisibilityChange)
}
