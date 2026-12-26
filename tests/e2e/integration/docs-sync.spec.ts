import { spawn, spawnSync, type ChildProcess } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import type { Page } from '@playwright/test'
import { expect, test } from '../../../internal/testing/src/playwright/index'

// 场景 14+15（计划 13.4）：文档演示与 props 调试 / 文档分类隔离 —— 跨组件组合：
// 与 docs.spec 的假路由演示不同，此处经 __FIT_DEMO_BASE__ 指向真实 playground（默认 5303），
// 验证 DemoPanel 属性命令真实传导到 FitConfigProvider（primaryColor → 按钮背景）、
// 重置回默认、真实源码/独立打开，以及站点主题联动真实 iframe 与基础/AI 分类隔离。
// docs 产物由 global-setup.ts 一次构建；本文件仅启动 preview（5335）。

const repoRoot = fileURLToPath(new URL('../../..', import.meta.url))
const DOCS_PORT = 5335
const DOCS_URL = `http://localhost:${DOCS_PORT}`
// 默认值必须与 internal/testing playwright config 的 webServer 端口（FIT_TEST_PORT ?? 5303）
// 一致：verify 不注入 FIT_TEST_PORT 时，5338（Q01 开发端口）会导致 iframe 指向无服务端口。
const DEMO_BASE = `http://localhost:${process.env.FIT_TEST_PORT ?? 5303}`

test.use({ baseURL: DOCS_URL })

let previewProcess: ChildProcess | null = null

test.beforeAll(async () => {
  // 等待 5335 空闲：同 worker 内相邻 spec（docs.spec）的 afterAll 释放端口可能有短暂延迟。
  // 超时仍被占用则判为残留旧服务，直接失败。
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
    // Windows shell:true 进程树须 /T 连子进程结束（与 docs.spec 一致）
    spawnSync('taskkill', ['/PID', String(previewProcess.pid), '/T', '/F'], { stdio: 'ignore' })
  } else {
    previewProcess.kill('SIGTERM')
  }
  previewProcess = null
})

test.beforeEach(async ({ page }) => {
  // 真实 playground 演示基址（DemoFrame resolveBase 支持 window.__FIT_DEMO_BASE__ 覆盖）
  await page.addInitScript((base) => {
    ;(window as unknown as { __FIT_DEMO_BASE__: string }).__FIT_DEMO_BASE__ = base
  }, DEMO_BASE)
})

const frameRoot = (page: Page) =>
  page.locator('.fit-demo-frame[data-demo="core/config-provider/basic"]')
const demoFrame = (page: Page) => page.frameLocator('[data-testid="demo-frame-iframe"]')

test('场景14 真实演示 props 调试：primaryColor 实时传导、重置回默认、源码与独立打开', async ({
  page,
}) => {
  await page.goto('/components/')
  const root = frameRoot(page)
  await expect(root).toHaveAttribute('data-status', 'ready', { timeout: 20_000 })
  const iframe = page.getByTestId('demo-frame-iframe')
  await expect(iframe).toHaveAttribute(
    'src',
    new RegExp(`${DEMO_BASE}/demo/core/config-provider/basic`),
  )

  // 默认 primaryColor=#0f766e → 真实 FitConfigProvider 外层按钮背景
  const outerBtn = demoFrame(page).locator('.cp-example__btn').first()
  await expect(outerBtn).toHaveCSS('background-color', 'rgb(15, 118, 110)')

  // DemoPanel 改 primaryColor → demo:update-props 命令 → 真实按钮背景实时变化
  const panel = page.getByTestId('demo-panel')
  const colorInput = panel.locator('.fit-demo-panel__text')
  await expect(colorInput).toHaveValue('#0f766e')
  await colorInput.fill('#e63946')
  await colorInput.dispatchEvent('change')
  await expect(outerBtn).toHaveCSS('background-color', 'rgb(230, 57, 70)')
  // 嵌套 Provider 的局部品牌色不受外层 props 覆盖影响
  const nestedBtn = demoFrame(page).locator('.cp-example__btn').nth(1)
  await expect(nestedBtn).toHaveCSS('background-color', 'rgb(139, 92, 246)')

  // 尺寸 select 命令下发 + 重置回默认（primaryColor 与按钮背景一并还原）
  await panel.locator('select').selectOption('lg')
  await expect(panel.locator('select')).toHaveValue('lg')
  await panel.getByTestId('demo-panel-reset').click()
  await expect(colorInput).toHaveValue('#0f766e')
  await expect(panel.locator('select')).toHaveValue('md')
  await expect(outerBtn).toHaveCSS('background-color', 'rgb(15, 118, 110)')

  // 真实源码与独立打开指向真实 playground
  await root.getByRole('button', { name: '查看源码' }).click()
  await expect(root.locator('.fit-demo-frame__source')).toContainText('FitConfigProvider')
  await expect(root.locator('.fit-demo-frame__source')).toContainText('#8b5cf6')
  await expect(root.getByRole('link', { name: '独立打开' })).toHaveAttribute(
    'href',
    new RegExp(`${DEMO_BASE}/demo/core/config-provider/basic`),
  )
})

test('场景15 分类隔离 × 真实演示主题联动：基础/AI 侧栏隔离、站点暗色同步真实 iframe', async ({
  page,
}) => {
  await page.goto('/components/')
  const root = frameRoot(page)
  await expect(root).toHaveAttribute('data-status', 'ready', { timeout: 20_000 })

  // 基础分区侧栏无 AI 项，真实演示 iframe 指向 core 演示
  const componentsSidebar = page.locator('.VPSidebar')
  await expect(componentsSidebar).toContainText('FitConfigProvider')
  await expect(componentsSidebar).not.toContainText('FitAi')
  await expect(page.getByTestId('demo-frame-iframe')).toHaveAttribute('src', /\/demo\/core\//)

  // 站点切暗色 → demo:update-theme 命令 → 真实 iframe html[data-fit-theme]=dark
  await expect(page.locator('html')).toHaveAttribute('data-fit-theme', 'light')
  const visibleSwitch = page.locator('button.VPSwitchAppearance:visible')
  if ((await visibleSwitch.count()) === 0) {
    const hamburger = page.locator('button.VPNavBarHamburger:visible')
    if ((await hamburger.count()) > 0) {
      await hamburger.click()
    } else {
      await page.locator('.VPNavBarExtra button').first().click()
    }
  }
  await page.locator('button.VPSwitchAppearance:visible').click()
  await expect(page.locator('html')).toHaveAttribute('data-fit-theme', 'dark')
  await expect(demoFrame(page).locator('html')).toHaveAttribute('data-fit-theme', 'dark', {
    timeout: 10_000,
  })

  // AI 分区：侧栏全为 /ai/、无基础演示 iframe（分类隔离）
  await page.goto('/ai/')
  const aiSidebar = page.locator('.VPSidebar')
  await expect(aiSidebar).not.toContainText('FitConfigProvider')
  await expect(page.locator('.fit-demo-frame')).toHaveCount(0)
  const aiLinks = await aiSidebar
    .locator('a')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''))
  expect(aiLinks.length).toBeGreaterThan(0)
  for (const href of aiLinks) expect(href.startsWith('/ai/')).toBe(true)

  // 回到基础分区：真实演示重新就绪
  await page.goto('/components/')
  await expect(frameRoot(page)).toHaveAttribute('data-status', 'ready', { timeout: 20_000 })
})
