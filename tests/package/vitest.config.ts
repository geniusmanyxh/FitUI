import { resolve } from 'node:path'
import { defineConfig } from 'vitest/config'

// P01 构建管线测试专用配置（根 vitest.config.ts 归 Lead，禁改）。
// 覆盖 tests/package 与 tests/treeshake；构建类测试串行执行避免夹具产物竞争。
export default defineConfig({
  root: resolve(import.meta.dirname, '../..'),
  test: {
    environment: 'node',
    maxWorkers: 2,
    fileParallelism: false,
    include: ['tests/package/**/*.test.ts', 'tests/treeshake/**/*.test.ts'],
    testTimeout: 240_000,
    hookTimeout: 240_000,
  },
})
