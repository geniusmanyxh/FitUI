import { defineConfig, devices } from '@playwright/test'

/**
 * 浏览器测试统一配置。
 *
 * 根 `playwright.config.ts` 仅 re-export 本文件，保证 `@playwright/test`
 * 的导入经由 `internal/testing` 的依赖解析（pnpm 严格隔离下根目录不可解析）。
 * 所有相对路径（testDir/outputDir/webServer.cwd）均以根配置文件所在目录（仓库根）为基准。
 */

const port = Number(process.env.FIT_TEST_PORT ?? 5303)
const baseURL = `http://localhost:${port}`
// 组件画廊宿主（C01+ 组件浏览器验收）；画廊侧 spec 用 test.use({ baseURL: galleryURL }) 覆盖。
const galleryPort = Number(process.env.FIT_GALLERY_TEST_PORT ?? 5310)
const galleryURL = `http://localhost:${galleryPort}`
// 订单管理参考应用（C15）；admin-example 侧 spec 用 test.use({ baseURL: adminURL }) 覆盖。
const adminPort = Number(process.env.FIT_ADMIN_TEST_PORT ?? 5148)
const adminURL = `http://localhost:${adminPort}`
// AI 工作台参考应用（A09）；ai-workspace-example 侧 spec 用 test.use({ baseURL: aiWorkspaceURL }) 覆盖。
const aiWorkspacePort = Number(process.env.FIT_AI_WORKSPACE_TEST_PORT ?? 5163)
const aiWorkspaceURL = `http://localhost:${aiWorkspacePort}`
// 1.x → 2.0 迁移参考应用（R05）；migration-example 侧 spec 用 test.use({ baseURL: migrationURL }) 覆盖。
const migrationPort = Number(process.env.FIT_MIGRATION_TEST_PORT ?? 5153)
const migrationURL = `http://localhost:${migrationPort}`
// AI 本地 HTTP 模拟服务端口（M5 A13）；N00 仅落地变量与默认值，完整消费接线随 A13 实现。
const aiMockPort = Number(process.env.FIT_AI_MOCK_PORT ?? 5508)
export { aiMockPort }

/** 任务卡约定的四档视口。 */
const viewports = [
  { name: 'desktop-1440', width: 1440, height: 900 },
  { name: 'laptop-1280', width: 1280, height: 800 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'mobile-390', width: 390, height: 844 },
] as const

/** 三大浏览器引擎。 */
const engines = [
  { name: 'chromium', device: devices['Desktop Chrome'] },
  { name: 'firefox', device: devices['Desktop Firefox'] },
  { name: 'webkit', device: devices['Desktop Safari'] },
] as const

/** e2e：3 浏览器 × 4 视口 = 12 个项目。 */
const e2eProjects = engines.flatMap((engine) =>
  viewports.map((viewport) => ({
    name: `${engine.name}-${viewport.name}`,
    testMatch: 'e2e/**/*.spec.ts',
    use: {
      ...engine.device,
      viewport: { width: viewport.width, height: viewport.height },
    },
  })),
)

export default defineConfig({
  testDir: './tests',
  outputDir: './test-results',
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  // 基准快照统一落在 tests/visual/__snapshots__/<project>/ 下，去掉平台后缀以便跨平台提交。
  snapshotPathTemplate: '{testDir}/visual/__snapshots__/{projectName}/{arg}{ext}',
  use: {
    baseURL,
    trace: 'retain-on-failure',
  },
  projects: [
    ...e2eProjects,
    {
      name: 'visual-chromium',
      testMatch: 'visual/**/*.spec.ts',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'a11y-chromium',
      testMatch: 'accessibility/**/*.spec.ts',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
  ],
  webServer: [
    {
      command: 'pnpm --filter @fit-apps/playground dev',
      env: { FIT_PLAYGROUND_PORT: String(port) },
      url: baseURL,
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
      stdout: 'ignore',
      stderr: 'pipe',
    },
    {
      command: 'pnpm --filter @fit-fixtures/component-gallery dev',
      env: { FIT_GALLERY_PORT: String(galleryPort) },
      url: galleryURL,
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
      stdout: 'ignore',
      stderr: 'pipe',
    },
    {
      command: 'pnpm --filter @fit-apps/admin-example dev',
      env: { FIT_ADMIN_PORT: String(adminPort) },
      url: adminURL,
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
      stdout: 'ignore',
      stderr: 'pipe',
    },
    {
      command: 'pnpm --filter @fit-apps/ai-workspace-example dev',
      env: { FIT_AI_WORKSPACE_PORT: String(aiWorkspacePort) },
      url: aiWorkspaceURL,
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
      stdout: 'ignore',
      stderr: 'pipe',
    },
    {
      command: 'pnpm --filter @fit-apps/migration-example dev',
      env: { FIT_MIGRATION_PORT: String(migrationPort) },
      url: migrationURL,
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
      stdout: 'ignore',
      stderr: 'pipe',
    },
  ],
})
