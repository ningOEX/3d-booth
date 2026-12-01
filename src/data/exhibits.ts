/**
 * 展品数据 — 极简结构
 * 只有图片 + 标题 + 模型路径，干净无冗余
 */
export interface Exhibit {
  /** 唯一标识 */
  id: string
  /** 展示标题 */
  name: string
  /** 卡片缩略图路径（放在 public/images/ 下） */
  image: string
  /** 3D 模型 glb 路径（放在 public/models/ 下） */
  modelUrl: string
  /** 是否显示透明黑方板，默认 true；false 时只看模型投影 */
  showBooth?: boolean
  /** 是否开启模型投影，默认 false；true 时主光 + shadowGround 一起启用 */
  castShadow?: boolean
}

export const exhibits: Exhibit[] = [
  {
    id: 'chibicharacter',
    name: 'chibicharacter',
    image: '/images/chibicharacter.webp',
    modelUrl: '/models/chibicharacter.glb',
    showBooth: false,
    castShadow: true,
  },
  {
    id: 'stylized_figure',
    name: 'stylized_figure',
    image: '/images/stylized_figure.webp',
    modelUrl: '/models/stylized_figure.glb',
    showBooth: false,
    castShadow: true,
  },
  {
    id: 'doll',
    name: 'Doll',
    image: '/images/doll.webp',
    modelUrl: '/models/doll.glb',
  },
  {
    id: 'ryan',
    name: 'Ryan',
    image: '/images/ryan.webp',
    modelUrl: '/models/ryan.glb',
  },
  {
    id: 'scooter',
    name: 'Scooter',
    image: '/images/scooter.webp',
    modelUrl: '/models/scooter.glb',
    showBooth: false,
    castShadow: true,
  },
  {
    id: 'kitten',
    name: 'Kitten',
    image: '/images/kitten.webp',
    modelUrl: '/models/kitten.glb',
  },
]
