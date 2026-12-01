import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig(({ command }) => ({
  // 开发模式本地访问用根路径，生产部署到 /3d 子路径
  base: command === 'build' ? '/3d/' : '/',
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
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        // three.js 体积大（完整引擎 ~590kB minified），单独打包
        // vue + pinia 体积小，合并为 vendor
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('/three/')) return 'three'
            if (id.includes('/vue/') || id.includes('/pinia/')) return 'vendor'
          }
        },
      },
    },
  },
}))
