import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import type { SceneManager } from './SceneManager'

/**
 * 光照系统 — 明亮纹理模式
 *
 * 问题定位：
 *   之前用 NoToneMapping + 黑色 PMREM + 极低灯光
 *   → 模型高光丢失、纹理细节被暗色掩盖、整体暗平
 *
 * 现在：
 *   1. 不覆盖 toneMapping — 让 renderer 的 ACESFilmicToneMapping + exposure 1.6 生效
 *      ACES 特性：高光自然压缩不炸白、暗部柔和提亮、颜色饱和但忠实（不会偏色）
 *   2. 恢复 RoomEnvironment — 给 PBR 材质真实的环境反射/高光
 *      玩偶皮肤/头发/衣服的高光细节会出来
 *   3. AmbientLight 0.9 — 更均匀的基础亮度，所有面的纹理都可见
 *   4. DirectionalLight 0.6 — 正面主光，让纹理有立体感但不过曝
 *   5. RimLight 0.25 — 轮廓勾边
 */
export function setupLighting(sm: SceneManager): void {
  const { scene, renderer } = sm

  // —— 1. RoomEnvironment ——
  // PMREM renderingScale 0.04 已经让环境光很弱（RoomEnvironment 本身就低强度）
  // 足够给 PBR 材质提供反射/高光，但不会像之前那么强到改变 baseColor 色相
  const pmremGenerator = new THREE.PMREMGenerator(renderer)
  scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture

  // —— 2. 环境光 — 均匀照亮所有面 ——
  const ambient = new THREE.AmbientLight(0xffffff, 0.63)
  scene.add(ambient)
  sm.ambientLight = ambient

  // —— 3. 正面主光 ——
  const key = new THREE.DirectionalLight(0xffffff, 0.42)
  key.position.set(3, 5, 4)
  scene.add(key)
  sm.keyLight = key

  // —— 4. 背侧补光 ——
  const back = new THREE.DirectionalLight(0xb8d4ff, 0.18)
  back.position.set(-4, 3, -3)
  scene.add(back)

  // —— 5. 轮廓勾边 ——
  const rim = new THREE.DirectionalLight(0xffffff, 0.18)
  rim.position.set(-2, 4, -5)
  scene.add(rim)
}
