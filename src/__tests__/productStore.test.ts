import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useExhibitStore } from '@/ui/stores/productStore'
import { exhibits } from '@/data/exhibits'

describe('useExhibitStore — 状态与交互逻辑', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('初始状态：列表 = exhibits，选中第一个展品，未加载', () => {
    const store = useExhibitStore()
    expect(store.list.length).toBe(exhibits.length)
    expect(store.selectedId).toBe(exhibits[0]!.id)
    expect(store.selected?.id).toBe(exhibits[0]!.id)
    expect(store.loading).toBe(false)
    expect(store.loadProgress).toBe(0)
  })

  it('select() 切换展品 — selected computed 同步更新', () => {
    const store = useExhibitStore()
    const targetId = exhibits[1]!.id

    store.select(targetId)
    expect(store.selectedId).toBe(targetId)
    expect(store.selected?.id).toBe(targetId)
  })

  it('select() 重复传入当前 id — 不应变化（防抖保护）', () => {
    const store = useExhibitStore()
    const originalId = store.selectedId

    store.select(originalId)
    expect(store.selectedId).toBe(originalId)
  })

  it('select() 传入不存在的 id — selected 变成 null', () => {
    const store = useExhibitStore()
    store.select('nonexistent-model')
    expect(store.selected).toBeNull()
    // selectedId 仍然被设置（没有防呆，实际开发可以加）
    expect(store.selectedId).toBe('nonexistent-model')
  })

  it('setLoading() 正确切换 loading 态和进度', () => {
    const store = useExhibitStore()

    store.setLoading(true, 30)
    expect(store.loading).toBe(true)
    expect(store.loadProgress).toBe(30)

    store.setLoading(true, 80)
    expect(store.loadProgress).toBe(80)

    store.setLoading(false, 0)
    expect(store.loading).toBe(false)
    expect(store.loadProgress).toBe(0)
  })

  it('场景状态初始值正确', () => {
    const store = useExhibitStore()
    expect(store.bgTheme).toBe('black')
    expect(store.lightStrength).toBe(0.5)
    expect(store.lightAngle).toBe(35)
    expect(typeof store.sidebarCollapsed).toBe('boolean')
  })

  it('select + setLoading 组合 — 模拟加载流程', () => {
    const store = useExhibitStore()
    const nextId = exhibits[2]!.id

    store.select(nextId)
    expect(store.selectedId).toBe(nextId)

    store.setLoading(true, 10)
    store.setLoading(true, 60)
    store.setLoading(true, 100)
    store.setLoading(false, 0)

    expect(store.selected?.id).toBe(nextId)
    expect(store.loading).toBe(false)
    expect(store.loadProgress).toBe(0)
  })
})
