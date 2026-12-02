<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, watch } from 'vue'
import type { Object3D, Mesh, Material } from 'three'
import { PMREMGenerator, MathUtils } from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { SceneManager } from '@/core/SceneManager'
import { setupLighting } from '@/core/Lighting'
import { LoadingManager, disposeObject } from '@/modules/LoadingManager'
import { useExhibitStore, type BgTheme } from '@/ui/stores/productStore'

const store = useExhibitStore()
const canvasRef = ref<HTMLCanvasElement | null>(null)

let sceneManager: SceneManager | null = null
let loadingManager: LoadingManager | null = null
let currentObj: Object3D | null = null
let fadeRaf: number | null = null

const DEFAULT_KEY = 0.6 // Lighting.ts key 基础强度
const KEY_RADIUS = 5 // 主光水平半径 sqrt(3²+4²)
const KEY_HEIGHT = 5

onMounted(async () => {
  if (!canvasRef.value) return
  sceneManager = new SceneManager(canvasRef.value)
  setupLighting(sceneManager)
  loadingManager = new LoadingManager()

  applyBgTheme(store.bgTheme)
  applyStrength(store.lightStrength)
  applyAngle(store.lightAngle)

  if (store.selected) await loadExhibit(store.selected.id)
})

onBeforeUnmount(() => {
  if (fadeRaf !== null) {
    cancelAnimationFrame(fadeRaf)
    fadeRaf = null
  }
  sceneManager?.dispose()
  sceneManager = null
})

// ————————————————————— 交互控件 → Three.js 同步 —————————————————————

watch(
  () => store.bgTheme,
  (t) => applyBgTheme(t),
)
watch(
  () => store.lightStrength,
  (s) => applyStrength(s),
)
watch(
  () => store.lightAngle,
  (a) => applyAngle(a),
)

function applyBgTheme(t: BgTheme) {
  if (t === 'starfield' && sceneManager) {
    if (sceneManager.starfieldPMREM) {
      // 缓存命中 — 直接切换，不需要 loading
      sceneManager.scene.background = sceneManager.starfieldPMREM
      return
    }
    // 首次加载星空 — 复用 store.loading 显示进度
    store.setLoading(true, 0)
    void sceneManager.loadStarfield((pct) => {
      if (pct < 0) {
        // 失败 — 保持 darkgray 回退（loadStarfield 已处理）
        store.setLoading(false)
      } else if (pct >= 100) {
        store.setLoading(false)
      } else {
        store.setLoading(true, pct)
      }
    })
    return
  }
  sceneManager?.setBackground(t)
}

function applyStrength(s: number) {
  if (!sceneManager) return
  // 主光强度
  if (sceneManager.keyLight) sceneManager.keyLight.intensity = DEFAULT_KEY * s
  // PBR 环境光强度（重建 PMREM 应用新 scale）
  // 注意：只在当前环境是 defaultEnv 时才重建；星空背景下不动
  if (sceneManager.scene.environment === sceneManager.defaultEnvPMREM) {
    const pmremGen = new PMREMGenerator(sceneManager.renderer)
    const newEnv = pmremGen.fromScene(
      new RoomEnvironment(),
      sceneManager.defaultEnvScale * s,
    ).texture
    sceneManager.scene.environment = newEnv
    sceneManager.defaultEnvPMREM?.dispose()
    sceneManager.defaultEnvPMREM = newEnv
    pmremGen.dispose()
  }
}

function applyAngle(deg: number) {
  if (!sceneManager?.keyLight) return
  const rad = MathUtils.degToRad(deg)
  sceneManager.keyLight.position.x = KEY_RADIUS * Math.sin(rad)
  sceneManager.keyLight.position.z = KEY_RADIUS * Math.cos(rad)
}

// ————————————————————— 展品加载 —————————————————————

async function loadExhibit(exhibitId: string) {
  if (!sceneManager || !loadingManager) return
  const exhibit = store.list.find((e) => e.id === exhibitId)
  if (!exhibit) return

  store.setLoading(true, 0)
  try {
    sceneManager.basePlate.visible = exhibit.showBooth !== false

    const wantShadow = exhibit.castShadow === true
    sceneManager.shadowGround.visible = wantShadow
    if (sceneManager.keyLight) sceneManager.keyLight.castShadow = wantShadow
    sceneManager.renderer.shadowMap.enabled = wantShadow

    const obj = await loadingManager.load(
      exhibit.modelUrl,
      (pct) => store.setLoading(true, pct),
      undefined,
      wantShadow,
    )
    if (currentObj) {
      sceneManager.scene.remove(currentObj)
      disposeObject(currentObj)
    }
    obj.traverse((child) => {
      const mesh = child as Mesh
      const mat = mesh.material as Material | Material[] | undefined
      if (!mat) return
      if (Array.isArray(mat))
        mat.forEach((m) => {
          m.transparent = true
          m.opacity = 0
        })
      else {
        mat.transparent = true
        mat.opacity = 0
      }
    })
    sceneManager.scene.add(obj)
    currentObj = obj

    const start = performance.now()
    const fadeIn = () => {
      const t = Math.min((performance.now() - start) / 300, 1)
      obj.traverse((child) => {
        const mesh = child as Mesh
        const mat = mesh.material as Material | Material[] | undefined
        if (!mat) return
        if (Array.isArray(mat))
          mat.forEach((m) => {
            m.opacity = t
          })
        else mat.opacity = t
      })
      if (t < 1) fadeRaf = requestAnimationFrame(fadeIn)
      else fadeRaf = null
    }
    fadeRaf = requestAnimationFrame(fadeIn)
  } catch (err) {
    console.error('[BoothViewer] load failed:', err)
  } finally {
    store.setLoading(false, 0)
  }
}

watch(
  () => store.selectedId,
  (newId) => {
    if (newId) loadExhibit(newId)
  },
)
</script>

<template>
  <div class="booth-stage relative flex-1 h-full overflow-hidden">
    <canvas ref="canvasRef" class="block w-full h-full absolute inset-0 z-0" />

    <!-- 侧边栏 Toggle 按钮（桌面端左侧悬浮 + 移动端顶部左 Menu 按钮）-->
    <button
      class="sidebar-toggle absolute z-40 flex items-center justify-center rounded-md bg-slate-900/80 backdrop-blur-md border border-slate-700/60 text-slate-300 hover:text-white hover:bg-slate-800/90 transition-all left-4 top-4"
      aria-label="Toggle sidebar"
      @click="store.sidebarCollapsed = !store.sidebarCollapsed"
    >
      <!-- 展开图标（汉堡菜单）-->
      <svg
        v-if="store.sidebarCollapsed"
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <line x1="3" y1="12" x2="21" y2="12" />
        <line x1="3" y1="6" x2="21" y2="6" />
        <line x1="3" y1="18" x2="21" y2="18" />
      </svg>
      <!-- 收起图标（双箭头）-->
      <svg
        v-else
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <polyline points="15 18 9 12 15 6" />
      </svg>
    </button>

    <!-- 顶部科技风标题 —— 窄屏时加 max-w-[92%] 避免溢出 -->
    <div
      v-if="store.selected"
      class="tech-header absolute top-4 md:top-6 left-1/2 -translate-x-1/2 z-30 pointer-events-none max-w-[92%] md:max-w-none"
    >
      <span class="corner-tl" /><span class="corner-bl" /> <span class="corner-tr" /><span
        class="corner-br"
      />
      <span class="tag shrink-0">EXHIBIT · {{ store.selected.id.toUpperCase() }}</span>
      <h2 class="title truncate">{{ store.selected.name }}</h2>
      <span class="status-line shrink-0">
        <span class="dot" />
        <span>LIVE</span>
      </span>
    </div>

    <!-- 底部控制面板 —— 内部内容约 710px，max 820px 留足余量，不会溢出 -->
    <div
      class="control-bar absolute bottom-4 md:bottom-6 left-1/2 -translate-x-1/2 z-30 flex flex-wrap md:flex-nowrap items-center justify-center gap-3 md:gap-6 px-3 md:px-5 py-2 md:py-3 rounded-xl backdrop-blur-md w-[min(100%,820px)]"
    >
      <!-- 背景切换：5 个色点 -->
      <div class="ctrl-group">
        <span class="ctrl-label">BG</span>
        <div class="bg-dots">
          <button
            v-for="t in ['white', 'black', 'gray', 'darkgray', 'starfield'] as BgTheme[]"
            :key="t"
            class="bg-dot"
            :class="{ active: store.bgTheme === t }"
            :data-theme="t"
            :style="{ background: bgColorMap[t] }"
            :title="t"
            @click="store.bgTheme = t"
          />
        </div>
      </div>

      <!-- STRENGTH 滑动条 — 控制 PMREM + 主光 -->
      <div class="ctrl-group">
        <span class="ctrl-label">STRENGTH</span>
        <input
          type="range"
          min="0.05"
          max="2.0"
          step="0.01"
          :value="store.lightStrength"
          class="ctrl-slider"
          @input="(e) => (store.lightStrength = parseFloat((e.target as HTMLInputElement).value))"
        />
        <span class="ctrl-value">{{ store.lightStrength.toFixed(2) }}</span>
      </div>

      <!-- ROTATION 滑动条 — 控制主光水平角度 -->
      <div class="ctrl-group">
        <span class="ctrl-label">ROTATION</span>
        <input
          type="range"
          min="0"
          max="360"
          step="1"
          :value="store.lightAngle"
          class="ctrl-slider"
          @input="(e) => (store.lightAngle = parseFloat((e.target as HTMLInputElement).value))"
        />
        <span class="ctrl-value">{{ store.lightAngle }}°</span>
      </div>
    </div>

    <Transition name="fade">
      <div
        v-if="store.loading"
        class="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-900/40 backdrop-blur-sm z-40"
      >
        <div class="w-56">
          <div class="h-1.5 rounded-full bg-slate-700/60 overflow-hidden">
            <div
              class="h-full rounded-full bg-gradient-to-r from-sky-400 to-indigo-400 transition-[width] duration-200 ease-out"
              :style="{ width: `${Math.max(2, store.loadProgress)}%` }"
            />
          </div>
          <div class="mt-2 text-center text-[11px] text-slate-400 tabular-nums tracking-wide">
            {{ store.loadProgress > 0 ? `${Math.round(store.loadProgress)}%` : '加载中...' }}
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script lang="ts">
/** 背景圆点按钮的颜色映射（展示用，SceneManager 内部用十六进制） */
export const bgColorMap: Record<BgTheme, string> = {
  white: '#f5f5f5',
  black: '#0a0a0a',
  gray: '#52525b',
  darkgray: '#262a33',
  starfield: 'linear-gradient(135deg, #0f0c29 0%, #302b63 50%, #24243e 100%)',
}
</script>

<style scoped>
.booth-stage {
  background: radial-gradient(ellipse at 50% 55%, #303642 0%, #262a33 50%, #1c1f27 100%);
}
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.25s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* —— 侧边栏 Toggle 按钮 —— */
.sidebar-toggle {
  width: 40px;
  height: 40px;
}
@media (max-width: 767px) {
  .sidebar-toggle {
    width: 44px;
    height: 44px;
  }
}

/* —— 科技风标题 —— */
.tech-header {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 8px 14px;
  background: linear-gradient(180deg, rgba(14, 22, 34, 0.85) 0%, rgba(10, 16, 26, 0.65) 100%);
  backdrop-filter: blur(10px);
  border-top: 1px solid rgba(14, 165, 233, 0.25);
  border-bottom: 1px solid rgba(14, 165, 233, 0.2);
  box-shadow:
    inset 2px 0 0 rgba(14, 165, 233, 0.35),
    inset -2px 0 0 rgba(14, 165, 233, 0.25),
    0 4px 24px rgba(0, 0, 0, 0.4);
  overflow: hidden;
}
@media (min-width: 768px) {
  .tech-header {
    gap: 18px;
    padding: 10px 28px;
  }
}
.corner-tl,
.corner-tr,
.corner-bl,
.corner-br {
  position: absolute;
  width: 12px;
  height: 12px;
  border-color: #38bdf8;
  border-style: solid;
}
.corner-tl {
  top: -1px;
  left: -1px;
  border-width: 1.5px 0 0 1.5px;
}
.corner-tr {
  top: -1px;
  right: -1px;
  border-width: 1.5px 1.5px 0 0;
}
.corner-bl {
  bottom: -1px;
  left: -1px;
  border-width: 0 0 1.5px 1.5px;
}
.corner-br {
  bottom: -1px;
  right: -1px;
  border-width: 0 1.5px 1.5px 0;
}
.tag {
  font-family: 'SF Mono', 'Menlo', 'Consolas', monospace;
  font-size: 9px;
  letter-spacing: 0.14em;
  color: #38bdf8;
  padding: 2px 6px;
  background: rgba(14, 165, 233, 0.08);
  border: 1px solid rgba(14, 165, 233, 0.25);
  border-radius: 2px;
}
@media (min-width: 768px) {
  .tag {
    font-size: 10px;
    letter-spacing: 0.18em;
    padding: 3px 8px;
  }
}
.title {
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: #e2e8f0;
  margin: 0;
  text-shadow: 0 0 18px rgba(56, 189, 248, 0.25);
  min-width: 0;
}
@media (min-width: 768px) {
  .title {
    font-size: 17px;
    letter-spacing: 0.08em;
  }
}
.status-line {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-family: 'SF Mono', 'Menlo', 'Consolas', monospace;
  font-size: 9px;
  letter-spacing: 0.14em;
  color: #22d3ee;
  padding: 2px 6px;
  background: rgba(34, 211, 238, 0.06);
  border: 1px solid rgba(34, 211, 238, 0.2);
  border-radius: 2px;
}
@media (min-width: 768px) {
  .status-line {
    font-size: 10px;
    letter-spacing: 0.2em;
    padding: 3px 8px;
    gap: 6px;
  }
}
.status-line .dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #22d3ee;
  box-shadow: 0 0 8px #22d3ee;
  animation: pulse 1.8s ease-in-out infinite;
}
@keyframes pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.35;
  }
}

/* —— 底部控制面板 —— */
.control-bar {
  background: rgba(14, 22, 34, 0.75);
  border: 1px solid rgba(14, 165, 233, 0.25);
  box-shadow:
    0 4px 24px rgba(0, 0, 0, 0.35),
    inset 0 0 0 1px rgba(56, 189, 248, 0.08);
}
.ctrl-group {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
@media (min-width: 768px) {
  .ctrl-group {
    gap: 10px;
  }
}
.ctrl-label {
  font-family: 'SF Mono', 'Menlo', 'Consolas', monospace;
  font-size: 10px;
  letter-spacing: 0.2em;
  color: #38bdf8;
  min-width: 50px;
}
@media (min-width: 768px) {
  .ctrl-label {
    min-width: 58px;
  }
}
.ctrl-value {
  font-family: 'SF Mono', 'Menlo', 'Consolas', monospace;
  font-size: 11px;
  color: #a5f3fc;
  min-width: 36px;
  text-align: right;
}

/* 背景切换圆点 */
.bg-dots {
  display: flex;
  gap: 6px;
}
.bg-dot {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  border: 1.5px solid rgba(148, 163, 184, 0.35);
  cursor: pointer;
  transition:
    transform 0.18s ease,
    border-color 0.18s ease,
    box-shadow 0.18s ease;
  padding: 0;
}
.bg-dot:hover {
  transform: scale(1.15);
  border-color: rgba(14, 165, 233, 0.7);
}
.bg-dot.active {
  transform: scale(1.1);
  border-color: #22d3ee;
  box-shadow: 0 0 0 2px rgba(34, 211, 238, 0.35);
}

/* 滑动条 */
.ctrl-slider {
  -webkit-appearance: none;
  appearance: none;
  width: 90px;
  height: 4px;
  background: linear-gradient(to right, #0ea5b7, #164e63);
  border-radius: 2px;
  outline: none;
  cursor: pointer;
}
@media (min-width: 768px) {
  .ctrl-slider {
    width: 120px;
  }
}
.ctrl-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: #38bdf8;
  border: 2px solid #0ea5b7;
  cursor: grab;
  box-shadow: 0 0 8px rgba(56, 189, 248, 0.6);
  transition:
    transform 0.15s ease,
    box-shadow 0.15s ease;
}
.ctrl-slider::-webkit-slider-thumb:hover,
.ctrl-slider:focus::-webkit-slider-thumb {
  transform: scale(1.2);
  box-shadow: 0 0 12px rgba(56, 189, 248, 0.9);
}
.ctrl-slider:active::-webkit-slider-thumb {
  cursor: grabbing;
  transform: scale(1.15);
}
.ctrl-slider::-moz-range-thumb {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: #38bdf8;
  border: 2px solid #0ea5b7;
  cursor: grab;
  box-shadow: 0 0 8px rgba(56, 189, 248, 0.6);
}
</style>
