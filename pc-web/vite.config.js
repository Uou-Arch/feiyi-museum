import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import path from 'node:path'

const rootDir = import.meta.dirname

// 代理配置：开发（server）与预览（preview）共用，避免预览时接口和图片全部 404
const apiProxy = {
  // 把 /api 转给后端，前端代码里就不需要写域名，也没有跨域
  '/api': { target: 'http://127.0.0.1:3000', changeOrigin: true },
  // 后端静态素材在 /uploads 下，必须一起代理，否则图片全裂
  '/uploads': { target: 'http://127.0.0.1:3000', changeOrigin: true }
}

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: { '@': path.resolve(rootDir, 'src') }
  },
  server: {
    port: 5173,
    host: true,
    proxy: apiProxy
  },
  preview: {
    port: 4173,
    host: true,
    proxy: apiProxy
  }
})
