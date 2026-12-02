import type { Object3D, Mesh, MeshStandardMaterial, Material } from 'three'
import { SRGBColorSpace, Box3, Vector3 } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js'

/**
 * 模型加载管理器 — 带进度回调、缓存、Draco 解压、阴影后处理
 */
export class LoadingManager {
  private loader: GLTFLoader
  private cache = new Map<string, Object3D>()

  constructor() {
    this.loader = new GLTFLoader()

    // Draco 解码器 — 有 Draco 压缩的 glb 自动解压；没用到也不报错
    const draco = new DRACOLoader()
    draco.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/')
    this.loader.setDRACOLoader(draco)
  }

  load(
    url: string,
    onProgress?: (percent: number) => void,
    onError?: (err: unknown) => void,
    castShadow = false,
  ): Promise<Object3D> {
    const cached = this.cache.get(url)
    if (cached) return Promise.resolve(this.prepareModel(cached.clone(true), castShadow))

    return new Promise((resolve, reject) => {
      this.loader.load(
        url,
        (gltf) => {
          this.cache.set(url, gltf.scene)
          resolve(this.prepareModel(gltf.scene.clone(true), castShadow))
        },
        (evt) => {
          if (onProgress && evt.total) {
            onProgress(Math.round((evt.loaded / evt.total) * 100))
          }
        },
        (err) => {
          if (onError) onError(err)
          reject(err)
        },
      )
    })
  }

  /** 加载后处理：阴影 + 色彩空间校准 + 尺寸归一化 */
  private prepareModel(obj: Object3D, castShadow = false): Object3D {
    obj.traverse((child) => {
      const mesh = child as Mesh
      if (!mesh.isMesh) return
      mesh.castShadow = castShadow
      mesh.receiveShadow = false // 自阴影通常很脏，关掉让模型本身干净

      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
      mats.forEach((mat) => {
        if (!mat) return
        const std = mat as MeshStandardMaterial
        if (std.map) std.map.colorSpace = SRGBColorSpace
      })
    })
    normalizeForBooth(obj)
    return obj
  }
}

/**
 * 把任意大小/朝向的 glb 模型归一化到标准位置
 * 目标：包围盒底部落在 y=0，整体占比约 1.5，水平居中
 */
export function normalizeForBooth(obj: Object3D): void {
  const bbox = new Box3().setFromObject(obj)
  const center = bbox.getCenter(new Vector3())
  const size = bbox.getSize(new Vector3())

  obj.position.x -= center.x
  obj.position.z -= center.z
  obj.position.y -= bbox.min.y

  const maxDim = Math.max(size.x, size.y, size.z)
  if (maxDim > 0) {
    const scale = 1.5 / maxDim
    obj.scale.setScalar(scale)
  }
}

/** 安全 dispose 一个 Object3D（替换展品时调用） */
export function disposeObject(obj: Object3D): void {
  obj.traverse((child) => {
    const mesh = child as Mesh
    if (mesh.geometry) mesh.geometry.dispose()
    const mat = mesh.material as Material | Material[] | undefined
    if (!mat) return
    if (Array.isArray(mat)) mat.forEach((m) => m.dispose())
    else mat.dispose()
  })
}
