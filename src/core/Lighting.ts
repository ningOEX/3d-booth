import { PMREMGenerator, DirectionalLight } from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import type { SceneManager } from './SceneManager'

/**
 * 光照系统 — PBR 环境 + 一盏可控主光
 *
 * STRENGTH 滑动条同时控制：
 *   PMREM scale × strength  —  PBR 环境光/反射整体亮度
 *   keyLight.intensity × strength  —  方向感主光强度
 * ROTATION 滑动条只转 keyLight 水平角度
 */
export function setupLighting(sm: SceneManager): void {
  const { scene, renderer } = sm

  // —— 1. RoomEnvironment PMREM ——
  // scale 0.2 是 STRENGTH=1.0 时的基准值
  // STRENGTH 滑动条 0.05~2.0 × 0.04 ~ 0.4
  const pmremGenerator = new PMREMGenerator(renderer)
  const defaultEnv = pmremGenerator.fromScene(new RoomEnvironment(), 0.2).texture
  scene.environment = defaultEnv
  sm.defaultEnvPMREM = defaultEnv
  sm.defaultEnvScale = 0.2  // 给 STRENGTH 控件算实际 scale 用

  // —— 2. 主光（方向感来源 + 阴影投射）——
  const key = new DirectionalLight(0xffffff, 0.6)
  key.position.set(3, 5, 4)

  // —— 阴影配置 ——
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.camera.left = -4
  key.shadow.camera.right = 4
  key.shadow.camera.top = 4
  key.shadow.camera.bottom = -4
  key.shadow.camera.near = 0.5
  key.shadow.camera.far = 50
  key.shadow.bias = -0.0005
  key.shadow.normalBias = 0.02

  scene.add(key)
  sm.keyLight = key
}
