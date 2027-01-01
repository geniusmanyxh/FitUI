import { spawn, spawnSync, type ChildProcess } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { expect, test } from '../../../internal/testing/src/playwright/index'

// R01 发布文档验收：迁移页 / 更新日志页可达、入口存在、迁移内容完整（环境升级 /
// 14 行映射 / 43 导出覆盖 / icons / 常见错误）、代码块复制、基础/AI 分类隔离回归。
// docs 产物由 global-setup.ts 一次性构建（Q01），此处仅启动 preview。
// 预览端口 5379 为 R01 自选（任务卡未分配 docs preview 端口，避开 AGENTS.md 全部已分配端口）。

const repoRoot = fileURLToPath(new URL('../../..', import.meta.url))
const DOCS_PORT = Number(process.env.FIT_DOCS_PREVIEW_PORT ?? 5379)
const DOCS_URL = `http://localhost:${DOCS_PORT}`
const MIGRATION_PATH = '/guide/migration.html'
const CHANGELOG_PATH = '/changelog/'

test.use({ baseURL: DOCS_URL })

let previewProcess: ChildProcess | null = null

test.beforeAll(async () => {
  // 端口等待 + preview 就绪可能超过默认 30s 钩子预算；钩子超时还会遗留进程撞端口。
  test.setTimeout(240_000)
  const freeDeadline = Date.now() + 15_000
  for (;;) {
    const occupied = await fetch(DOCS_URL).then(
      () => true,
      () => false,
    )
    if (!occupied) break
    if (Date.now() > freeDeadline) {
      throw new Error(`docs preview 端口 ${DOCS_PORT} 已被占用，请先清理残留服务再运行`)
    }
    await new Promise((resolve) => setTimeout(resolve, 300))
  }
  previewProcess = spawn(
    'pnpm',
    ['--filter', '@fit-apps/docs', 'exec', 'vitepress', 'preview', '--port', String(DOCS_PORT)],
    { cwd: repoRoot, shell: true, detached: true, stdio: 'ignore' },
  )
  const deadline = Date.now() + 60_000
  for (;;) {
    try {
      const response = await fetch(DOCS_URL)
      if (response.ok) break
    } catch {
      // 服务尚未就绪，继续轮询
    }
    if (Date.now() > deadline) throw new Error('docs preview 启动超时')
    await new Promise((resolve) => setTimeout(resolve, 500))
  }
})

test.afterAll(() => {
  if (!previewProcess?.pid) return
  if (process.platform === 'win32') {
    // Windows 下 shell:true 产生进程树，必须 /T 连子进程一起结束
    spawnSync('taskkill', ['/PID', String(previewProcess.pid), '/T', '/F'], { stdio: 'ignore' })
  } else {
    previewProcess.kill('SIGTERM')
  }
  previewProcess = null
})

test.beforeEach(async ({ page, context, browserName }) => {
  // clipboard 权限授予仅 Chromium 支持；其余浏览器注入 writeText 记录桩（docs.spec 先例）
  if (browserName === 'chromium') {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  } else {
    await page.addInitScript(() => {
      const texts: string[] = []
      ;(window as unknown as { __copiedTexts: string[] }).__copiedTexts = texts
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: {
          writeText: (text: string) => {
            texts.push(text)
            return Promise.resolve()
          },
        },
      })
    })
  }
})

/** <960 时侧栏收进抽屉，先经 VPLocalNav「菜单」按钮展开（docs.spec 先例）。 */
async function openSidebarIfNeeded(page: import('@playwright/test').Page) {
  const viewport = page.viewportSize()
  if (viewport && viewport.width < 960) {
    const menuButton = page.getByRole('button', { name: '菜单', exact: true })
    await expect(menuButton).toBeVisible()
    await menuButton.click()
    await expect(page.locator('.VPSidebar')).toHaveClass(/open/)
  }
}

test('迁移页可达：侧边栏入口存在，环境升级/映射/43 导出/icons/常见错误章节完整', async ({
  page,
}) => {
  await page.goto(MIGRATION_PATH)
  await expect(page.getByRole('heading', { level: 1, name: '从 1.x 迁移' })).toBeVisible()

  await openSidebarIfNeeded(page)
  const sidebarLink = page.locator('.VPSidebar a', { hasText: '从 1.x 迁移' })
  // SSR 产物 href 带 .html，客户端水合后为 clean URL；两种形态均指向迁移页
  await expect(sidebarLink).toHaveAttribute('href', /^\/guide\/migration(\.html)?$/)

  // R01 完善后的必备章节（D01 初版框架上扩展）
  for (const heading of [
    '环境升级',
    '包名与导入变更',
    '组件与 API 映射',
    '公开导出覆盖核对表（43 项）',
    '图标消费方式',
    'ConfigProvider 与主题迁移',
    '常见迁移错误',
    '已知破坏性变更',
  ]) {
    await expect(page.getByRole('heading', { level: 2, name: heading })).toBeAttached()
  }

  // 计划 16.3 映射表关键行：特例改名与变量/类名前缀
  const content = page.locator('.vp-doc')
  await expect(content).toContainText('FToolTip')
  await expect(content).toContainText('FitTooltip')
  await expect(content).toContainText('FModal')
  await expect(content).toContainText('FitDialog')
  await expect(content).toContainText('--f-*')
  await expect(content).toContainText('--fit-*')

  // 43 个原公开导出逐一记录：覆盖表恰 43 行数据
  const exportRows = page.locator('#r01-export-coverage table tbody tr')
  await expect(exportRows).toHaveCount(43)
  await expect(content).toContainText('FButtonGroup')
  await expect(content).toContainText('FSkeletonItem')
})

test('更新日志页可达：导航入口存在、占位移除、2.0 摘要分基础/AI 两节并链接迁移指南', async ({
  page,
}) => {
  await page.goto(CHANGELOG_PATH)
  await expect(page.getByRole('heading', { level: 1, name: '更新日志' })).toBeVisible()

  // 顶栏导航入口（移动端收进菜单，DOM 恒在）
  await expect(page.locator('.VPNavBar a[href="/changelog/"]').first()).toBeAttached()

  // 占位声明必须移除
  await expect(page.locator('.vp-doc')).not.toContainText('占位页面')

  // 2.0 变更摘要分基础 / AI 两节（alpha.2 起更新日志含多个版本节，取首个匹配避免严格模式冲突）
  await expect(page.getByRole('heading', { name: /基础组件/ }).first()).toBeAttached()
  await expect(page.getByRole('heading', { name: /AI 组件/ }).first()).toBeAttached()
  await expect(page.locator('.vp-doc')).toContainText('2.0.0-alpha.1')

  // 链接迁移指南与破坏性变更披露
  await expect(page.locator('.vp-doc a[href^="/guide/migration"]').first()).toBeAttached()
  await expect(page.locator('.vp-doc')).toContainText('破坏性变更')
})

test('代码块复制：迁移页安装命令复制成功并进入 copied 态', async ({ page, browserName }) => {
  await page.goto(MIGRATION_PATH)
  const codeBlock = page.locator('div[class*="language-"]').filter({ hasText: 'pnpm add' }).first()
  const copyButton = codeBlock.locator('> button.copy')
  await expect(copyButton).toBeAttached()
  await copyButton.click()
  await expect(copyButton).toHaveClass(/copied/)

  // 实证复制文本：chromium 读真实剪贴板，其余浏览器读 writeText 记录桩
  const copied =
    browserName === 'chromium'
      ? await page.evaluate(() => navigator.clipboard.readText())
      : await page.evaluate(() => {
          const texts = (window as unknown as { __copiedTexts: string[] }).__copiedTexts
          return texts[texts.length - 1] ?? ''
        })
  expect(copied).toContain('pnpm add @geniusmanyxh/fit-ui')

  // copied 态 2s 后自动复位
  await expect(copyButton).not.toHaveClass(/copied/, { timeout: 5_000 })
})

test('分类隔离回归：基础侧栏无 AI 项，AI 侧栏链接全部指向 /ai/', async ({ page }) => {
  await page.goto('/components/')
  const componentsSidebar = page.locator('.VPSidebar')
  await expect(componentsSidebar).toContainText('FitConfigProvider')
  await expect(componentsSidebar).not.toContainText('FitAi')
  const componentLinks = await componentsSidebar
    .locator('a')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''))
  expect(componentLinks.length).toBeGreaterThan(0)
  for (const href of componentLinks) expect(href.startsWith('/ai/')).toBe(false)

  await page.goto('/ai/')
  const aiSidebar = page.locator('.VPSidebar')
  await expect(aiSidebar).not.toContainText('FitConfigProvider')
  const aiLinks = await aiSidebar
    .locator('a')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''))
  expect(aiLinks.length).toBeGreaterThan(0)
  for (const href of aiLinks) expect(href.startsWith('/ai/')).toBe(true)
})
