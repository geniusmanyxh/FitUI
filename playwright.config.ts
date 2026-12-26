// 根配置作为入口：实际定义位于 internal/testing，
// 以便 `@playwright/test` 经由该包的依赖解析（pnpm 严格隔离）。
// 此处仅追加 globalSetup 字段（Q01：docs 产物一次构建，供 docs 与集成 docs-sync 共享）。
import config from './internal/testing/src/playwright/config'

export default { ...config, globalSetup: './tests/e2e/global-setup.ts' }
