<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useExhibitStore } from '@/ui/stores/productStore'
import ProductCard from './ProductCard.vue'

const store = useExhibitStore()

/** 断点 768px —— Tailwind 的 md 断点，与 CSS 里 md:hidden / md:flex 保持一致 */
const MD_BREAKPOINT = 768

/** 响应式检测是否移动端（窗口宽度 < md 断点） */
const windowWidth = ref(typeof window !== 'undefined' ? window.innerWidth : 1024)
const isMobile = computed(() => windowWidth.value < MD_BREAKPOINT)

function onResize() {
  windowWidth.value = window.innerWidth
}

function toggle() {
  store.sidebarCollapsed = !store.sidebarCollapsed
}
function openPanel() {
  store.sidebarCollapsed = false
}
function closePanel() {
  store.sidebarCollapsed = true
}

onMounted(() => {
  window.addEventListener('resize', onResize)
  // 移动端进入页面时默认让抽屉关闭（节省屏幕空间）
  if (isMobile.value) store.sidebarCollapsed = true
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
})

defineExpose({ openPanel, closePanel, toggle })
</script>

<template>
  <!-- 桌面端侧边栏（宽度过渡动画）—— 仅非移动端渲染 -->
  <aside
    v-if="!isMobile"
    class="h-full flex flex-col border-r border-slate-800/50 bg-slate-900/40 backdrop-blur-xl transition-[width] duration-300 ease-out"
    :class="store.sidebarCollapsed ? 'w-0 overflow-hidden border-r-0' : 'w-[260px]'"
  >
    <template v-if="!store.sidebarCollapsed">
      <header class="px-5 pt-6 pb-4 border-b border-slate-800/40">
        <h1 class="text-sm font-semibold tracking-wide text-slate-400 uppercase">Exhibits</h1>
      </header>

      <div class="flex-1 overflow-y-auto py-4 px-5 space-y-4 scrollbar-none">
        <ProductCard
          v-for="e in store.list"
          :key="e.id"
          :exhibit="e"
          :active="store.selectedId === e.id"
          @select="store.select"
        />
      </div>
    </template>
  </aside>

  <!-- 移动端 H5：slide-over 抽屉 + 遮罩（用 Teleport 挂到 body）—— 仅移动端渲染 -->
  <Teleport to="body" v-if="isMobile">
    <Transition name="drawer">
      <aside
        v-if="!store.sidebarCollapsed"
        class="fixed inset-y-0 left-0 z-50 w-[280px] max-w-[80vw] flex flex-col border-r border-slate-800/50 bg-slate-900/95 backdrop-blur-xl shadow-2xl"
      >
        <header class="px-5 pt-6 pb-4 border-b border-slate-800/40 flex items-center justify-between">
          <h1 class="text-sm font-semibold tracking-wide text-slate-400 uppercase">Exhibits</h1>
          <button
            class="close-btn w-8 h-8 rounded-md flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-700/50 transition"
            aria-label="Close sidebar"
            @click="closePanel"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </header>

        <div class="flex-1 overflow-y-auto py-4 px-5 space-y-4 scrollbar-none">
          <ProductCard
            v-for="e in store.list"
            :key="e.id"
            :exhibit="e"
            :active="store.selectedId === e.id"
            @select="() => { store.select(e.id); closePanel() }"
          />
        </div>
      </aside>
    </Transition>

    <!-- 移动端遮罩层 -->
    <Transition name="fade">
      <div
        v-if="!store.sidebarCollapsed"
        class="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm"
        @click="closePanel"
      />
    </Transition>
  </Teleport>
</template>

<style scoped>
/* 隐藏滚动条但保持可滚动 */
.scrollbar-none {
  scrollbar-width: none;
  -ms-overflow-style: none;
}
.scrollbar-none::-webkit-scrollbar {
  display: none;
  width: 0;
  height: 0;
}

/* 抽屉动画 */
.drawer-enter-active,
.drawer-leave-active {
  transition: transform 0.28s cubic-bezier(0.4, 0, 0.2, 1);
}
.drawer-enter-from,
.drawer-leave-to {
  transform: translateX(-100%);
}

/* 遮罩淡入淡出 */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
