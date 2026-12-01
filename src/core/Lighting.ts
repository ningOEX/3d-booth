import * as THREE from 'three'
import type { SceneManager } from './SceneManager'

/**
 * 光照系统 — PBR 三点布光
 *
 * 星空 Panorama 改为**按需懒加载**：
 *   默认黑色主题不加载 PNG，零网络请求
 *   用户点击 starfield 背景色点时，由 SceneManager.loadStarfield() 按需加载
 */
export function setupLighting(sm: SceneManager): void {
  const { scene } = sm

  // 默认无环境贴图 — 模型只有三点布光，无 PBR 反射
  scene.environment = null

  // —— 环境光 — 均匀照亮所有面 ——
  const ambient = new THREE.AmbientLight(0xffffff, 1.26)   // 0.63 × 2
  scene.add(ambient)
  sm.ambientLight = ambient

  // —— 3. 正面主光 — 只有 castShadow 展品才开启投影（由 BoothViewer 控制）——
  const key = new THREE.DirectionalLight(0xffffff, 0.84)    // 0.42 × 2
  key.position.set(3, 5, 4)
  key.castShadow = false  // 默认关，按需开启
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.camera.near = 0.1
  key.shadow.camera.far = 20
  key.shadow.camera.left = -3
  key.shadow.camera.right = 3
  key.shadow.camera.top = 3
  key.shadow.camera.bottom = -3
  key.shadow.bias = -0.0008   // 抑制 shadow acne
  key.shadow.normalBias = 0.02
  scene.add(key)
  sm.keyLight = key  // 暴露给外层按展品切换

  // —— 4. 背侧补光（不投阴影）——
  const back = new THREE.DirectionalLight(0xb8d4ff, 0.18)
  back.position.set(-4, 3, -3)
  back.castShadow = false
  scene.add(back)

  // —— 5. 轮廓勾边（不投阴影）——
  const rim = new THREE.DirectionalLight(0xffffff, 0.18)
  rim.position.set(-2, 4, -5)
  rim.castShadow = false
  scene.add(rim)
}
