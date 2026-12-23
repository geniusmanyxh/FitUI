import { fileURLToPath } from 'node:url'

// 文档侧本地单测配置：仅覆盖无 Vue 依赖的纯协议桥模块（jsdom）。
// docs 包不能新增依赖（frozen lockfile），故不 import 'vitest/config'，
// 由根 workspace 的 vitest 通过 --config 指定本文件运行。
// '@fit-internal/shared' 通过 alias 指向源码入口（docs 独立 vue 3.5 边界，禁链 workspace vue）。
export default {
  root: fileURLToPath(new URL('.', import.meta.url)),
  resolve: {
    alias: {
      '@fit-internal/shared': fileURLToPath(
        new URL('../../packages/shared/src/index.ts', import.meta.url),
      ),
    },
  },
  test: {
    environment: 'jsdom',
    maxWorkers: 2,
    include: ['.vitepress/theme/__tests__/**/*.test.ts'],
  },
}
