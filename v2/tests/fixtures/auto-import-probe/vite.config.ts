import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import { createVaporAutoImport } from '../../../internal/generators/src/templates/vapor-plugin'

// P01 自研 Vapor 自动导入验收夹具（ADR-001 第 8 条失败基线）。
// unplugin-vue-components 对 Vapor codegen 不兼容，改用 enforce:pre SFC 源码级插件。
// 非工作区包（无 package.json），从 v2 根执行：
//   pnpm exec vite build --config tests/fixtures/auto-import-probe/vite.config.ts
export default defineConfig({
  root: import.meta.dirname,
  plugins: [
    createVaporAutoImport({
      components: { FitProbe: { from: '/src/components/fit-probe.vue', default: true } },
    }),
    vue(),
  ],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
})
