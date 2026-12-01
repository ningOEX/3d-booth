<script setup lang="ts">
import ProductList from '@/ui/components/ProductList.vue'
import BoothViewer from '@/ui/components/BoothViewer.vue'
</script>

<template>
  <div class="flex h-screen w-screen overflow-hidden">
    <ProductList />
    <BoothViewer />
  </div>
</template>
