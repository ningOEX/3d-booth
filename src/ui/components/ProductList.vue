<script setup lang="ts">
import { useExhibitStore } from '@/ui/stores/productStore'
import ProductCard from './ProductCard.vue'

const store = useExhibitStore()
</script>

<template>
  <aside
    class="w-60 h-full flex flex-col border-r border-slate-800/50 bg-slate-900/40 backdrop-blur-xl"
  >
    <header class="px-5 pt-6 pb-3 border-b border-slate-800/40">
      <h1 class="text-sm font-semibold tracking-wide text-slate-400 uppercase">Exhibits</h1>
    </header>

    <div class="flex-1 overflow-y-auto product-list-scroll py-2">
      <ProductCard
        v-for="e in store.list"
        :key="e.id"
        :exhibit="e"
        :active="store.selectedId === e.id"
        @select="store.select"
      />
    </div>
  </aside>
</template>
