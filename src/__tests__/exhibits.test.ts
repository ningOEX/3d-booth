import { describe, it, expect } from 'vitest'
import { exhibits, type Exhibit } from '@/data/exhibits'

describe('exhibits — 展品数据完整性校验', () => {
  it('展品列表非空', () => {
    expect(exhibits.length).toBeGreaterThan(0)
  })

  it('每个展品必填字段齐全（id/name/image/modelUrl）', () => {
    for (const e of exhibits) {
      expect(e.id, `${e.id ?? '<empty>'}: id 缺失`).toBeTruthy()
      expect(e.name, `${e.id}: name 缺失`).toBeTruthy()
      expect(e.image, `${e.id}: image 缺失`).toBeTruthy()
      expect(e.modelUrl, `${e.id}: modelUrl 缺失`).toBeTruthy()
    }
  })

  it('所有 id 唯一（防止重复渲染）', () => {
    const ids = new Set(exhibits.map((e) => e.id))
    expect(ids.size).toBe(exhibits.length)
  })

  it('image 路径以 /images/ 开头、以 .webp 结尾', () => {
    for (const e of exhibits) {
      expect(e.image.startsWith('/images/'), `${e.id}: image 路径不规范`).toBe(true)
      expect(e.image.endsWith('.webp'), `${e.id}: image 应为 webp`).toBe(true)
    }
  })

  it('modelUrl 路径以 /models/ 开头、以 .glb 结尾', () => {
    for (const e of exhibits) {
      expect(e.modelUrl.startsWith('/models/'), `${e.id}: modelUrl 路径不规范`).toBe(true)
      expect(e.modelUrl.endsWith('.glb'), `${e.id}: modelUrl 应为 glb`).toBe(true)
    }
  })

  it('可选字段类型正确（showBooth / castShadow）', () => {
    for (const e of exhibits) {
      if (e.showBooth !== undefined) expect(typeof e.showBooth).toBe('boolean')
      if (e.castShadow !== undefined) expect(typeof e.castShadow).toBe('boolean')
    }
  })

  it('第一个展品的 id 是初始选中项（Store 初始化用 exhibits[0]）', () => {
    const first: Exhibit = exhibits[0]!
    expect(first.id).toBe('chibicharacter')
    expect(first.modelUrl).toBe('/models/chibicharacter.glb')
  })
})
