import { resolve } from 'node:path'
import { defineConfig } from 'vitest/config'

// E03 专项性能场景回归守卫专用配置：与既有 8 场景守卫隔离，
// 由根脚本 test:perf:scenarios 在运行 apps/benchmark/run-scenarios.mjs 后调用。
export default defineConfig({
  root: resolve(import.meta.dirname, '../..'),
  test: {
    environment: 'node',
    include: ['tests/perf/scenarios/**/*.test.ts'],
  },
})
