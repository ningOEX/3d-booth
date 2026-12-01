<script setup lang="ts">
import { computed } from 'vue'
import type { Exhibit } from '@/data/exhibits'

const props = defineProps<{ exhibit: Exhibit; active: boolean }>()
const emit = defineEmits<{ select: [id: string] }>()

const imgClass = computed(() => [
  'exhibit-card',
  props.active ? 'is-active' : '',
])
</script>

<template>
  <div
    :class="imgClass"
    @click="emit('select', exhibit.id)"
  >
    <img
      :src="exhibit.image"
      :alt="exhibit.name"
      loading="lazy"
    />
    <div class="exhibit-label">{{ exhibit.name }}</div>
  </div>
</template>

<style scoped>
.exhibit-card {
  /* 响应式：桌面端 210px，移动端抽屉里自适应不溢出 */
  width: min(100%, 210px);
  aspect-ratio: 1 / 1;
  position: relative;
  overflow: hidden;
  border-radius: 10px;
  cursor: pointer;
  transition:
    transform 0.35s cubic-bezier(0.2, 0.8, 0.2, 1),
    box-shadow 0.35s ease,
    border-color 0.3s ease;
  border: 1.5px solid transparent;
  background: #1e222b;
}
.exhibit-card img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.5s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.exhibit-label {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 28px 14px 10px;
  font-size: 13px;
  font-weight: 500;
  color: #f1f5f9;
  background: linear-gradient(to top, rgba(0,0,0,0.7) 0%, rgba(0,0,0,0) 100%);
  opacity: 0;
  transform: translateY(8px);
  transition:
    opacity 0.3s ease,
    transform 0.3s ease;
  pointer-events: none;
}

/* hover 过渡 —— 隔离到有真实 hover 能力的设备（桌面端），移动端触摸设备不会触发 */
@media (hover: hover) and (pointer: fine) {
  .exhibit-card:hover {
    transform: translateY(-3px) scale(1.02);
    box-shadow: 0 10px 30px rgba(14, 165, 233, 0.18);
    border-color: rgba(14, 165, 233, 0.35);
  }
  .exhibit-card:hover img {
    transform: scale(1.08);
  }
  .exhibit-card:hover .exhibit-label {
    opacity: 1;
    transform: translateY(0);
  }
}

/* 选中态（所有设备） */
.exhibit-card.is-active {
  border-color: #38bdf8;
  box-shadow: 0 0 0 2px rgba(56, 189, 248, 0.3), 0 8px 28px rgba(14, 165, 233, 0.25);
}
.exhibit-card.is-active img {
  transform: scale(1.05);
}
.exhibit-card.is-active .exhibit-label {
  opacity: 1;
  transform: translateY(0);
}
</style>
