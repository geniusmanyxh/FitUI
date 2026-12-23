// 根配置仅作为入口 re-export：实际定义位于 internal/testing，
// 以便 `@playwright/test` 经由该包的依赖解析（pnpm 严格隔离）。
export { default } from './internal/testing/src/playwright/config'
