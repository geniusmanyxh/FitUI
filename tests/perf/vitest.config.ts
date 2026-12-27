import { resolve } from 'node:path'
import { defineConfig } from 'vitest/config'

// Q03 性能回归守卫专用配置（根 vitest.config.ts 归 Lead，禁改；不并入 unit 套件）。
// 仅包含 tests/perf 顶层用例（8 场景守卫、口径/守卫/夹具单测）；
// 专项场景守卫位于 tests/perf/scenarios/，由 vitest.scenarios.config.ts 单独运行。
export default defineConfig({
  root: resolve(import.meta.dirname, '../..'),
  test: {
    environment: 'node',
    include: ['tests/perf/*.test.ts'],
  },
})
