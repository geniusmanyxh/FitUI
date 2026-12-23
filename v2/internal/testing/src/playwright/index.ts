// 浏览器测试统一入口。
//
// pnpm 严格隔离下，`tests/` 目录无法直接解析裸 `@playwright/test`
// （它仅是 `@fit-internal/testing` 的 devDependency）。本 barrel 位于
// internal/testing 内部，可正常解析 `@playwright/test`，再向外 re-export，
// 供 tests/e2e、tests/visual、tests/accessibility 以相对路径导入。
//
// 待 Lead 在根 package.json 接入 `@playwright/test`（或经 --filter 接线 scripts）后，
// 可平滑切换为规范的裸导入。
export { devices, expect, test } from '@playwright/test'
export * from './a11y'
export * from './visual'
