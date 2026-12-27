import { resolve } from 'node:path'
import { defineConfig } from 'vitest/config'

// U05 真实发布包消费验收专用配置（根 vitest.config.ts 归 Lead，禁改）。
// 复用 tests/package 与 tests/treeshake 既有消费测试；全部串行执行，避免共享消费夹具并发覆盖构建目录。
export default defineConfig({
  root: resolve(import.meta.dirname, '../..'),
  test: {
    environment: 'node',
    maxWorkers: 1,
    fileParallelism: false,
    include: [
      'tests/consumer/**/*.test.ts',
      'tests/package/examples.test.ts',
      'tests/treeshake/style-consumption.test.ts',
      'tests/treeshake/style-browser.test.ts',
      'tests/treeshake/size-audit.test.ts',
    ],
    testTimeout: 600_000,
    hookTimeout: 600_000,
  },
})
