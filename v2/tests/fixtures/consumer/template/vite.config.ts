import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import fitVaporPlugin from '@fit-fixtures/build-probe/vite'

// 消费侧配置：Vapor 自动导入插件来自 tarball 的 ./vite 子路径（dist 产物）。
export default defineConfig({
  plugins: [fitVaporPlugin(), vue()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    minify: false,
    cssMinify: false,
  },
})
