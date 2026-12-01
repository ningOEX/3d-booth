import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { exhibits, type Exhibit } from '@/data/exhibits'

export type BgTheme = 'white' | 'black' | 'gray' | 'darkgray' | 'starfield'

/**
 * 展品状态 Store — 极简：选中 + 加载状态 + 场景交互状态
 */
export const useExhibitStore = defineStore('exhibit', () => {
  const list = ref<Exhibit[]>(exhibits)
  const selectedId = ref<string>(exhibits[0]?.id ?? '')
  const loading = ref(false)
  const loadProgress = ref(0)

  // —— UI 状态 ——
  /** 侧边栏是否收起（桌面端收起=宽度0；移动端收起=抽屉隐藏） */
  const sidebarCollapsed = ref(false)

  // —— 场景交互控件状态 ——
  /** 背景主题 */
  const bgTheme = ref<BgTheme>('black')
  /** 主光强度倍率 0~2，默认 0.20（原值 × 倍率） */
  const lightStrength = ref(0.20)
  /** 主光水平角度（度）0~360，0°=正面(+Z方向) */
  const lightAngle = ref(35)  // 默认主光 position (3,5,4) 对应的水平角

  const selected = computed<Exhibit | null>(
    () => list.value.find((e) => e.id === selectedId.value) ?? null
  )

  function select(id: string) {
    if (selectedId.value === id) return   // 防重复加载（mounted 初始化时避免 watch 重复触发）
    selectedId.value = id
  }

  function setLoading(state: boolean, progress = 0) {
    loading.value = state
    loadProgress.value = progress
  }

  return {
    list, selectedId, selected, loading, loadProgress,
    sidebarCollapsed,
    bgTheme, lightStrength, lightAngle,
    select, setLoading,
  }
})
