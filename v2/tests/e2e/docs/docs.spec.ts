import { spawn, spawnSync, type ChildProcess } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { expect, test } from '../../../internal/testing/src/playwright/index'

// D01 文档壳验收：布局尺寸 / 导航隔离 / 分区搜索 / DemoFrame 协议 / 响应式。
// 文档站自行 build + preview（默认 5335），Playground 演示用 route 假页面按协议应答。
// 预览端口可经 FIT_DOCS_PREVIEW_PORT 覆盖：5335 已被 C10 复用为测试端口（AGENTS.md 端口表），
// 兄弟 worktree 并行跑 docs e2e 时会互撞 5335（D03 第二轮全量实测）。D03 基建修复，不改断言。

const repoRoot = fileURLToPath(new URL('../../..', import.meta.url))
const DOCS_PORT = Number(process.env.FIT_DOCS_PREVIEW_PORT ?? 5335)
const DOCS_URL = `http://localhost:${DOCS_PORT}`

test.use({ baseURL: DOCS_URL })

let previewProcess: ChildProcess | null = null

// 假 Playground 演示页：按 ADR-003 协议回 ready/resize，记录收到的命令。
function demoPageHtml(mode: 'ready' | 'error'): string {
  const boot =
    mode === 'ready'
      ? "post({ type: 'demo:ready', height: 120 })"
      : "post({ type: 'demo:error', message: '演示渲染失败（测试注入）' })"
  return `<!doctype html>
<html><body><div id="props"></div><script>
const url = new URL(location.href)
const parentOrigin = url.searchParams.get('parentOrigin')
const id = decodeURIComponent(url.pathname.split('/demo/')[1])
const post = (msg) => window.parent.postMessage({ source: 'fit-demo', version: 1, id, ...msg }, parentOrigin)
document.documentElement.setAttribute('data-fit-theme', url.searchParams.get('theme') || 'light')
window.addEventListener('message', (e) => {
  const d = e.data
  if (!d || d.source !== 'fit-demo' || d.id !== id) return
  if (d.type === 'demo:update-props') document.getElementById('props').textContent = JSON.stringify(d.props)
  if (d.type === 'demo:update-theme') document.documentElement.setAttribute('data-fit-theme', d.theme)
  if (d.type === 'demo:reset') document.getElementById('props').textContent = 'reset'
})
window.__fitResize = (h) => post({ type: 'demo:resize', height: h })
${boot}
</script></body></html>`
}

const demoResponse = (mode: 'ready' | 'error') => ({
  status: 200,
  contentType: 'text/html; charset=utf-8',
  body: demoPageHtml(mode),
})

test.beforeAll(async () => {
  // build + preview 需要比默认 30s 更长的钩子预算（同机多任务并行时 build 变慢；
  // 钩子超时还会遗留 preview 进程导致下一项目撞端口）。D03 基建修复，不改断言。
  test.setTimeout(240_000)
  // 5335 已被占用时直接失败，避免在残留旧服务 / 旧产物上静默运行。
  const occupied = await fetch(DOCS_URL).then(
    () => true,
    () => false,
  )
  if (occupied) {
    throw new Error(`docs preview 端口 ${DOCS_PORT} 已被占用，请先清理残留服务再运行`)
  }
  const build = spawnSync('pnpm', ['--filter', '@fit-apps/docs', 'build'], {
    cwd: repoRoot,
    shell: true,
    encoding: 'utf-8',
  })
  if (build.status !== 0) {
    throw new Error(
      `docs build 失败（exit ${build.status}）：\n${build.stdout ?? ''}\n${build.stderr ?? ''}`,
    )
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
  // clipboard 权限授予仅 Chromium 支持（firefox/webkit 会抛 Unknown permission）。
  // 其余浏览器注入 writeText 决议桩保证复制路径确定性；拒绝用例自身的桩注册在后会覆盖它。
  if (browserName === 'chromium') {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  } else {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText: () => Promise.resolve() },
      })
    })
  }
  await page.route('**/demo/**', (route) => route.fulfill(demoResponse('ready')))
})

test('布局尺寸：顶栏 64 / 侧栏 248 / 大纲 200 / 正文 ≤960', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/guide/introduction.html')

  const nav = await page.locator('.VPNavBar').boundingBox()
  expect(nav?.height).toBe(64)

  const sidebar = await page.locator('.VPSidebar').boundingBox()
  expect(sidebar?.width).toBe(248)

  const aside = page.locator('.VPDoc .aside-container')
  await expect(aside).toBeVisible()
  const asideBox = await aside.boundingBox()
  expect(asideBox?.width).toBe(200)

  const content = await page.locator('.VPDoc.has-aside .content-container').boundingBox()
  expect(content?.width).toBeLessThanOrEqual(960)
})

test('响应式：<1280 隐藏大纲，<960 侧栏变抽屉，390 无横向溢出', async ({ page }) => {
  await page.goto('/guide/introduction.html')

  await page.setViewportSize({ width: 1279, height: 800 })
  await expect(page.locator('.VPDoc .aside')).toBeHidden()

  await page.setViewportSize({ width: 959, height: 800 })
  // <960 时侧栏入口是 VPLocalNav 的“菜单”按钮（抽屉）
  const menuButton = page.getByRole('button', { name: '菜单', exact: true })
  await expect(menuButton).toBeVisible()
  await menuButton.click()
  await expect(page.locator('.VPSidebar')).toHaveClass(/open/)

  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/components/')
  await expect(page.locator('.fit-demo-frame')).toBeVisible()
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  )
  expect(overflow).toBeLessThanOrEqual(1)
})

test('导航隔离：基础侧栏无 AI 项，AI 侧栏无基础项', async ({ page }) => {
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

test('分区搜索：基础分区搜不到 AI 独有内容，AI 分区可以', async ({ page }) => {
  // “单独”仅出现在 AI 分区页面（CJK 分词后仍是 AI 独有词元）
  const query = '单独'

  await page.goto('/components/')
  await page.getByRole('button', { name: '搜索文档' }).click()
  await page.locator('#localsearch-input').fill(query)
  await expect(page.locator('.VPLocalSearchBox .no-results')).toBeVisible({ timeout: 10_000 })
  await page.keyboard.press('Escape')

  await page.goto('/ai/')
  await page.getByRole('button', { name: '搜索文档' }).click()
  await page.locator('#localsearch-input').fill(query)
  await expect(page.locator('.VPLocalSearchBox .result').first()).toBeVisible({ timeout: 10_000 })
})

test('DemoFrame：ready 定高、resize 跟随、源码与独立打开', async ({ page }) => {
  await page.goto('/components/')
  const frameRoot = page.locator('.fit-demo-frame[data-demo="core/config-provider/basic"]')
  await expect(frameRoot).toHaveAttribute('data-status', 'ready', { timeout: 10_000 })

  const iframe = page.getByTestId('demo-frame-iframe')
  await expect(iframe).toBeVisible()
  const box = await iframe.boundingBox()
  expect(box?.height).toBe(120)
  await expect(iframe).toHaveAttribute('src', /\/demo\/core\/config-provider\/basic\?/)
  await expect(iframe).toHaveAttribute('src', /theme=light/)

  // resize 事件驱动高度
  await expect.poll(() => page.frames().some((frame) => frame.url().includes('/demo/'))).toBe(true)
  const demoFrame = page.frames().find((frame) => frame.url().includes('/demo/'))!
  await demoFrame.evaluate(() =>
    (window as unknown as { __fitResize: (h: number) => void }).__fitResize(240),
  )
  await expect.poll(async () => (await iframe.boundingBox())?.height).toBe(240)

  // 查看源码 / 复制 / 独立打开
  await frameRoot.getByRole('button', { name: '查看源码' }).click()
  await expect(frameRoot.locator('.fit-demo-frame__source')).toContainText('FitConfigProvider')
  await frameRoot.getByRole('button', { name: '复制' }).click()
  await expect(frameRoot.getByRole('button', { name: '已复制' })).toBeVisible()
  await expect(frameRoot.getByRole('link', { name: '独立打开' })).toHaveAttribute(
    'href',
    /\/demo\/core\/config-provider\/basic\?/,
  )
})

test('DemoPanel：属性命令与重置命令按协议下发', async ({ page }) => {
  await page.goto('/components/')
  const frameRoot = page.locator('.fit-demo-frame[data-demo="core/config-provider/basic"]')
  await expect(frameRoot).toHaveAttribute('data-status', 'ready', { timeout: 10_000 })

  const props = page.frameLocator('[data-testid="demo-frame-iframe"]').locator('#props')
  const panel = page.getByTestId('demo-panel')
  await expect(panel).toBeVisible()

  await panel.locator('select').selectOption('lg')
  await expect(props).toContainText('"size":"lg"')

  await panel.getByTestId('demo-panel-reset').click()
  await expect(props).toHaveText('reset')
  await expect(panel.locator('select')).toHaveValue('md')
})

test('主题联动：站点切换暗色同步 data-fit-theme 与 iframe 命令', async ({ page }) => {
  await page.goto('/components/')
  const frameRoot = page.locator('.fit-demo-frame[data-demo="core/config-provider/basic"]')
  await expect(frameRoot).toHaveAttribute('data-status', 'ready', { timeout: 10_000 })
  await expect(page.locator('html')).toHaveAttribute('data-fit-theme', 'light')

  // ≥1280：navbar 开关直接可见（DOM 中另有汉堡菜单内的隐藏实例，取可见者）；
  // 768–1279：开关收进 VPNavBarExtra「更多」flyout，先点开触发按钮；
  // <768：Extra 隐藏、汉堡菜单可见，先展开汉堡菜单。
  const visibleSwitch = page.locator('button.VPSwitchAppearance:visible')
  if ((await visibleSwitch.count()) === 0) {
    const hamburger = page.locator('button.VPNavBarHamburger:visible')
    if ((await hamburger.count()) > 0) {
      await hamburger.click()
    } else {
      await page.locator('.VPNavBarExtra button').first().click()
    }
  }
  await visibleSwitch.first().click()
  await expect(page.locator('html')).toHaveAttribute('data-fit-theme', 'dark')

  const demoHtml = page.frameLocator('[data-testid="demo-frame-iframe"]').locator('html')
  await expect(demoHtml).toHaveAttribute('data-fit-theme', 'dark')
})

test('DemoFrame：demo:error 进入错误态并可重试恢复', async ({ page }) => {
  await page.route('**/demo/**', (route) => route.fulfill(demoResponse('error')))
  await page.goto('/components/')

  const error = page.getByTestId('demo-frame-error')
  await expect(error).toBeVisible({ timeout: 10_000 })
  await expect(error).toContainText('演示渲染失败（测试注入）')
  await expect(page.getByTestId('demo-frame-iframe')).toHaveCount(0)

  // 移除错误注入路由，恢复默认 ready 应答后重试
  await page.unroute('**/demo/**')
  await page.route('**/demo/**', (route) => route.fulfill(demoResponse('ready')))
  await page.getByTestId('demo-frame-retry').click()
  await expect(page.locator('.fit-demo-frame')).toHaveAttribute('data-status', 'ready', {
    timeout: 10_000,
  })
})

test('DemoFrame：clipboard 拒绝时复制按钮短暂显示「复制失败」', async ({ page }) => {
  // 注入 writeText 拒绝，模拟权限被拒 / 非安全上下文
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: () => Promise.reject(new Error('clipboard denied (test)')) },
    })
  })
  await page.goto('/components/')
  const frameRoot = page.locator('.fit-demo-frame[data-demo="core/config-provider/basic"]')
  await expect(frameRoot).toHaveAttribute('data-status', 'ready', { timeout: 10_000 })

  await frameRoot.getByRole('button', { name: '复制', exact: true }).click()
  await expect(frameRoot.getByRole('button', { name: '复制失败', exact: true })).toBeVisible()
  // 1.5s 后恢复为「复制」
  await expect(frameRoot.getByRole('button', { name: '复制', exact: true })).toBeVisible({
    timeout: 5_000,
  })
})

test('DemoFrame：无 ready 超时进入错误态（__FIT_DEMO_BASE__ 注入）', async ({ page }) => {
  await page.addInitScript(() => {
    ;(window as unknown as { __FIT_DEMO_BASE__?: string }).__FIT_DEMO_BASE__ =
      'http://localhost:59999'
  })
  await page.route('**/demo/**', (route) => route.abort())
  await page.goto('/components/')

  await expect(page.getByTestId('demo-frame-loading')).toBeVisible()
  await expect(page.getByTestId('demo-frame-error')).toBeVisible({ timeout: 15_000 })
  await expect(page.getByTestId('demo-frame-error')).toContainText('演示加载超时')
  // 错误态不渲染 iframe，基址注入经“独立打开”链接断言
  await expect(
    page.locator('.fit-demo-frame').getByRole('link', { name: '独立打开' }),
  ).toHaveAttribute('href', /^http:\/\/localhost:59999\//)
})
