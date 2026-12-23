import vue from '@vitejs/plugin-vue'
import Components from 'unplugin-vue-components/vite'
import { defineConfig } from 'vite'

// 阶段 0 最小验证：unplugin-vue-components 能否识别 Vapor 模板中的组件。
// 非工作区包（无 package.json），从 v2 根执行：
//   pnpm exec vite build --config tests/fixtures/auto-import-probe/vite.config.ts
export default defineConfig({
  root: import.meta.dirname,
  plugins: [vue(), Components({ dirs: ['src/components'], dts: false })],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
})
