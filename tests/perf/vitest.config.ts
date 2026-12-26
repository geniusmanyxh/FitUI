import { resolve } from 'node:path'
import { defineConfig } from 'vitest/config'

// Q03 性能回归守卫专用配置（根 vitest.config.ts 归 Lead，禁改；不并入 unit 套件）。
export default defineConfig({
  root: resolve(import.meta.dirname, '../..'),
  test: {
    environment: 'node',
    include: ['tests/perf/**/*.test.ts'],
  },
})
