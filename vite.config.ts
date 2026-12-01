import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  plugins: [vue(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    host: true,
    port: 5017,
  },
  build: {
    rollupOptions: {
      output: {
        /**
         * 代码分块 — Three.js + Vue 各自独立 chunk
         * 浏览器可并行下载，且用户只切换展品时 three chunk 可完全走缓存
         */
        manualChunks: {
          'three': ['three'],
          'vue': ['vue', 'pinia'],
        },
      },
    },
  },
})
