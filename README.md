# 3D Booth — 真实物品 3D 展示台

<p align="center">
  <strong>Vue 3 + Three.js 打造的 Web 端交互式 3D 展品展台</strong><br>
  <sub>360° 旋转缩放 · 实时灯光调试 · 多主题背景 · 桌面 / H5 双模式响应式</sub>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Vue-3.5-42b883?logo=vue.js&logoColor=white" alt="Vue 3.5"/>
  <img src="https://img.shields.io/badge/Three.js-0.170-000?logo=three.js&logoColor=white" alt="Three.js"/>
  <img src="https://img.shields.io/badge/Vite-6.0-646cff?logo=vite&logoColor=white" alt="Vite"/>
  <img src="https://img.shields.io/badge/TypeScript-5.6-3178c6?logo=typescript&logoColor=white" alt="TypeScript"/>
  <img src="https://img.shields.io/badge/Pinia-2.2-yellow" alt="Pinia"/>
  <img src="https://img.shields.io/badge/Tailwind-4.0-cyan?logo=tailwindcss&logoColor=white" alt="Tailwind"/>
</p>

---

## ✨ 项目亮点

- **ResizeObserver 监听 Canvas 本身** — 而非 window.resize，精准捕获侧边栏收起/展开等非窗口级尺寸变化，杜绝模型拉伸变形
- **PBR 环境反射与主题绑定** — 星空主题下 `scene.environment = PMREM`，其他主题反射为空
- **程序化 Canvas 柔和方形投影** — 非实体黑方板，多层 shadowBlur + radial gradient 反洗，只有外沿虚影
- **ShaderMaterial 距离衰减网格** — 单层 GridHelper + 自定义 GLSL 片段着色器，从模型中心向外自然淡出
- **自动旋转智能暂停** — 仅监听 canvas pointer 事件避免 UI 操作误触发；5 秒无操作自动恢复；visibility 联动
- **duplicate ID 早返回** — 展品 Store 防重复加载，mounted 初始化时避免 watch 重复触发

---

## 功能特性

- **3D 展品查看**：Three.js + GLTFLoader 加载 glb 模型，OrbitControls 360° 旋转缩放
- **三点布光**：Ambient + Directional（主光/补光/轮廓光），强度和角度实时可调
- **5 种背景**：白 / 黑 / 灰 / 暗灰 / 星空 Panorama（按需懒加载）
- **侧边栏可收起**：桌面端宽度过渡动画（260px ↔ 0px，300ms）
- **H5 移动端兼容**：< 768px 自动切换为 Teleport 抽屉 + 遮罩层，点卡片自动关闭
- **科技风 UI**：四角 L 形装饰 + LIVE 呼吸点 + 青色调光面板
- **桌面端 / 移动端完全隔离渲染**：`v-if="isMobile"` + resize 监听，避免冗余 DOM

## 技术栈

| 类别 | 技术 | 版本 |
|------|------|------|
| 框架 | Vue | ^3.5 |
| 语言 | TypeScript | ~5.6 |
| 构建 | Vite | ^6.0 |
| 3D 渲染 | Three.js | ^0.170 |
| 状态管理 | Pinia | ^2.2 |
| 样式 | Tailwind CSS | ^4.0 (Vite Plugin) |
| glb 工具 | @gltf-transform/* | ^4.5 |

## 快速开始

```bash
# 安装依赖
npm install

# 启动开发服务器（端口 5017）
npm run dev

# 生产构建
npm run build

# 预览构建产物
npm run preview
```

Dev Server 启动后访问 `http://localhost:5017`。

## 🤖 Trae Skill 能力

本项目内置了面向 Trae AI 助手的自动化 Skill，位于 `.trae/skills/` 目录下。在 Trae 中直接用自然语言触发即可。

| Skill | 触发指令示例 | 做什么 |
|-------|-------------|--------|
| **git-push** | "帮我推送代码" / "提交一下" / "git push" | 自动检查 Git 状态 → 生成中文提交信息 → add → commit → push，推送失败自动增大缓冲区重试 |

> Skill 是项目级配置，提交到 Git 后团队成员拉取仓库都能直接使用。如需新增 Skill，在 `.trae/skills/<skill-name>/SKILL.md` 按 Trae Skill 规范创建即可。

## 目录结构

```
3D-Booth/
├── .trae/skills/         # Trae AI 自动化 Skill
│   └── git-push/SKILL.md     # Git 提交推送自动化
├── public/
│   ├── images/           # 展品缩略图 (webp)
│   ├── models/           # 3D 模型 (glb)
│   └── env/              # 环境贴图（星空全景）
├── scripts/              # 辅助脚本（glb 工具链）
├── src/
│   ├── core/             # Three.js 场景层
│   │   ├── SceneManager.ts    # 场景/相机/渲染器 + 地板 + 投影地面
│   │   ├── Lighting.ts        # 三点布光系统
│   │   └── Booth.ts           # 展台几何体（方板 + 网格）
│   ├── data/
│   │   └── exhibits.ts        # Exhibit 接口 + 展品数据
│   ├── modules/
│   │   ├── LoadingManager.ts  # GLTFLoader + DRACOLoader + normalizeForBooth
│   │   └── modelHelpers.ts    # 模型辅助函数
│   ├── ui/
│   │   ├── components/
│   │   │   ├── BoothViewer.vue     # Three.js Canvas + Toggle 按钮 + 控制面板
│   │   │   ├── ProductList.vue     # 桌面侧边栏 / 移动抽屉（v-if="isMobile"）
│   │   │   ├── ProductCard.vue     # 展品卡片（响应式 + hover 隔离）
│   │   │   └── App.vue             # 根组件，flex 布局
│   │   └── stores/
│   │       └── productStore.ts     # Pinia Store
│   ├── utils/
│   │   └── performance.ts       # ACESFilmicToneMapping 等性能配置
│   ├── styles/
│   │   └── global.css            # Tailwind + 自定义滚动条
│   ├── main.ts                   # 入口，Vue + Pinia
│   └── vite-env.d.ts
├── index.html
├── vite.config.ts                # @ alias + port 5017 + Tailwind Plugin
├── tsconfig.json
└── package.json
```

## 核心架构

### 双模式渲染（侧边栏）

```
┌─ 窗口宽度 >= 768px ───────┐      ┌─ 窗口宽度 < 768px ──────┐
│ isMobile = false          │      │ isMobile = true         │
│ ProductList 渲染:          │      │ ProductList 渲染:        │
│   v-if="!isMobile"        │      │   <Teleport to="body">  │
│   <aside class="flex">    │      │   固定定位 + 遮罩层      │
│   width: 260px ↔ 0px     │      │   max-w-[80vw] 抽屉滑入 │
└────────────────────────────┘      └─────────────────────────┘
```

- 宽度切换通过 Pinia Store 的 `sidebarCollapsed` 状态驱动
- 移动端进入页面默认 `sidebarCollapsed = true`（节省屏幕空间）
- 点击抽屉内卡片自动调用 `closePanel()` 关闭抽屉

### 背景切换（懒加载星空）

```
点击星空色点
  → SceneManager.setBackground('starfield')
  → 检测 starfieldPMREM === null
  → TextureLoader.load(panorama.png)
  → PMREMGenerator.fromEquirectangular()
  → 缓存到 sceneManager.starfieldPMREM
  → scene.background = scene.environment = pmrem.texture
```

默认主题黑色，**不主动加载星空**，避免浪费带宽。

### Lighting 系统

```
AmbientLight (1.26)           — 环境光，基准亮度
DirectionalLight KEY (0.84)   — 主光，水平角度可调 0~360°（滑动条）
DirectionalLight BACK (0.18)   — 背侧补光
DirectionalLight RIM (0.18)    — 轮廓勾边

强度滑动条：sceneManager.ambientLight/keyLight.intensity *= strength(0.2~2.0)
角度滑动条：KEY 光 position 绕 Y 轴旋转
```

### ProductCard 响应式策略

```css
width: min(100%, 210px);   /* 抽屉窄屏自动缩小不溢出 */
aspect-ratio: 1/1;
:hover { ... }             /* 隔离到 @media(hover:hover) and (pointer: fine)
                              移动端触摸点击后不会"粘住" hover 态 */
```

## 配置说明

### Vite

```ts
// vite.config.ts
server.port = 5017          // Dev Server 端口
resolve.alias['@'] = './src'// 路径别名
plugins: [vue(), tailwindcss()] // Tailwind v4 via Vite Plugin
```

### Exhibit 接口

```ts
export interface Exhibit {
  id: string                // 唯一标识
  name: string              // 展示标题
  image: string             // 卡片缩略图路径
  modelUrl: string          // glb 模型路径
  showBooth?: boolean       // 默认 true；false 时隐藏透明黑方板
  castShadow?: boolean      // 默认 false；true 时主光 + 投影地面一起启用
}
```

添加新展品：在 `src/data/exhibits.ts` 追加一条记录，把 glb 和 webp 放到 `public/models/` 和 `public/images/`。

### Pinia Store 状态

| 字段 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `sidebarCollapsed` | `boolean` | `false` | 侧边栏/抽屉是否收起 |
| `bgTheme` | `BgTheme` | `'black'` | 背景主题 |
| `lightStrength` | `number` | `1.0` | 主光/环境光倍率 0.2~2.0 |
| `lightAngle` | `number` | `35` | 主光水平角度 0~360° |
| `loading` / `loadProgress` | `boolean` / `number` | — | 展品加载态 |

## 布局保险策略

| 组件 | 问题 | 方案 |
|------|------|------|
| 控制条宽度 | `vw` 与 `left-1/2` 参照系不对齐，侧边栏展开时右侧溢出 | `w-[min(100%,820px)]` 相对 booth-stage |
| 控制条溢出 | 桌面端 slider 140px 导致内部 772px > stage 宽度 | slider 缩至 120px，三组总宽 ~708px |
| 标题溢出 | 长展品名 + 窄 booth-stage | `max-w-[92%] overflow-hidden` + `.truncate min-width:0` |
| hover 粘住 | 移动端触摸点击后 hover 不消失 | `@media (hover:hover) and (pointer:fine)` 隔离 |
| 冗余 DOM | 桌面端 body 里挂着不用的抽屉 | `v-if="isMobile"` + resize 监听精确控制 |

## 生产构建（优化后）

```
dist/
├── index.html                 0.62 kB
├── assets/index-*.css        ~27 kB   (gzip ~6 kB)
├── assets/vue-*.js           ~80 kB   (gzip ~32 kB)   ← Vue + Pinia （可缓存）
├── assets/index-*.js         ~87 kB   (gzip ~26 kB)   ← 业务代码
├── assets/three-*.js         ~520 kB  (gzip ~132 kB)  ← Three.js （最大，可长期缓存）
├── models/*.glb
├── images/*.webp
└── env/a_beautiful__detailed_starfield.png
```

**对比优化前**（单 chunk 686 kB / 188 kB gzip）：
- 业务代码从 686 kB → 87 kB（-87%）
- 3 chunk 可并行下载，Three.js 改版本时用户无需重下 vue/index

### 性能策略

| 优化 | 位置 | 效果 |
|------|------|------|
| 死代码消除 | LoadingManager 删除 modelHelpers/程序化模型/RoundedBoxGeometry | 省 ~73 kB |
| manualChunks | vite.config 拆 three / vue / index | 框架代码走浏览器缓存，独立 chunk |
| resize 防抖 | SceneManager 100ms setTimeout | 拖动窗口不再每像素重排 |
| visibility pause | 页面隐藏时整个帧循环（含 controls.update）停转 | GPU/CPU 无效消耗归零 |
| 懒加载星空 | SceneManager.loadStarfield() 首访 starfield 触发 | 默认黑色主题零网络请求 |
| 像素比上限 | performance.ts min(DPR, 2) | 高分屏 GPU 过载保护 |
| 阴影按需开 | keyLight.castShadow 只有 castShadow 展品才 true | 默认 shader 成本归零 |

## License

MIT
