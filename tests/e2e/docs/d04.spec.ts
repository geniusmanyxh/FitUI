import { spawn, spawnSync, type ChildProcess } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from '../../../internal/testing/src/playwright/index'

// D04 AI 文档区验收：总览/安装可达（nav 数据驱动）/ 搜索限定双侧互斥 /
// 分类隔离回归 / 安装页代码块复制。
// docs 产物由 global-setup.ts 一次性构建（Q01），此处仅启动 preview。
// 预览端口 5358 为 D04 分配（AGENTS.md 端口表）；任务卡备注 5357 已被
// Windows http.sys 保留（D03 实测 EACCES），不使用。

const repoRoot = fileURLToPath(new URL('../../..', import.meta.url))
const DOCS_PORT = Number(process.env.FIT_DOCS_PREVIEW_PORT ?? 5358)
const DOCS_URL = `http://localhost:${DOCS_PORT}`

// 期望清单直接消费生成产物 docs-nav.json（禁手写重复清单）。
// A01/A02 未合并时 categories 为空：只断言占位与框架章节，合并后自动升级为链接断言。
const aiNav = JSON.parse(
  readFileSync(join(repoRoot, 'packages', 'ai', 'src', 'generated', 'docs-nav.json'), 'utf-8'),
) as { categories: Record<string, { name: string; dir: string; docs: string }[]> }
const aiEntries = Object.values(aiNav.categories).flat()

test.use({ baseURL: DOCS_URL })

let previewProcess: ChildProcess | null = null

// 假 Playground 演示页：按 ADR-003 协议回 ready，避免基础总览演示壳进入超时错误态。
const demoHtml = `<!doctype html>
<html><body><script>
const url = new URL(location.href)
const parentOrigin = url.searchParams.get('parentOrigin')
const id = decodeURIComponent(url.pathname.split('/demo/')[1])
window.parent.postMessage({ source: 'fit-demo', version: 1, id, type: 'demo:ready', height: 120 }, parentOrigin)
</script></body></html>`

test.beforeAll(async () => {
  // preview 就绪等待可能超过默认 30s 钩子预算；钩子超时还会遗留进程撞端口。
  test.setTimeout(240_000)
  // 等待 5358 空闲（≤15s）：相邻 spec afterAll 释放端口可能有短暂延迟。
  // 超时仍被占用则判为残留旧服务，直接失败，避免在旧产物上静默运行。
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
  // clipboard 权限授予仅 Chromium 支持（firefox/webkit 会抛 Unknown permission）。
  // 其余浏览器注入 writeText 记录桩：既保证复制路径确定性，又能实证复制文本。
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
  await page.route('**/demo/**', (route) =>
    route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: demoHtml }),
  )
})

test('AI 总览与安装页可达，组件链接与生成 nav 一致', async ({ page }) => {
  await page.goto('/ai/')
  await expect(page.getByRole('heading', { level: 1, name: 'AI 组件总览' })).toBeVisible()
  // 聊天示例框架章节与可复制示例代码块（ADR-006 §4 范式）
  await expect(page.getByRole('heading', { level: 2, name: '聊天示例框架' })).toBeVisible()
  await expect(page.locator('.VPDoc div[class*="language-vue"]').first()).toBeVisible()

  // 组件链接数据驱动：与 docs-nav.json 的 docs 字段完全一致（空 nav 时为占位文案）
  const hrefs = await page
    .locator('.VPDoc a[href^="/ai/"]')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''))
  const componentLinks = hrefs.filter(
    (href) => href.split('#')[0].replace(/\.html$/, '') !== '/ai/installation',
  )
  const linkedPages = new Set(componentLinks.map((href) => href.split('#')[0]))
  const expectedPages = new Set(aiEntries.map((entry) => `/${entry.docs}`))
  expect(linkedPages).toEqual(expectedPages)
  if (aiEntries.length === 0) {
    await expect(page.locator('.VPDoc')).toContainText('AI 组件文档建设中')
  } else {
    // 只断言已合并（nav 已列出）页面可达且含组件名
    for (const entry of aiEntries) {
      const response = await page.request.get(`${DOCS_URL}/${entry.docs}`)
      expect(response.ok(), `/${entry.docs} 应可达`).toBe(true)
      expect(await response.text()).toContain(entry.name)
    }
  }

  await page.goto('/ai/installation')
  await expect(page.getByRole('heading', { level: 1, name: '安装（AI 组件）' })).toBeVisible()
  await expect(page.locator('.VPDoc')).toContainText('pnpm add @geniusmanyxh/fit-ai')
})

test('搜索限定双侧互斥：AI 结果全在 /ai/，基础独有词 AI 无结果，反之亦然', async ({ page }) => {
  // 基础分区先证明 FitButton 是基础独有词（有结果），再到 AI 分区断言无结果
  await page.goto('/components/')
  await page.getByRole('button', { name: '搜索文档' }).click()
  await page.locator('#localsearch-input').fill('FitButton')
  const baseResults = page.locator('.VPLocalSearchBox .result')
  await expect(baseResults.first()).toBeVisible({ timeout: 10_000 })
  const baseHrefs = await baseResults.evaluateAll((links) =>
    links.map((link) => link.getAttribute('href') ?? ''),
  )
  expect(baseHrefs.length).toBeGreaterThan(0)
  for (const href of baseHrefs) expect(href.startsWith('/components/')).toBe(true)
  // “单独”仅出现在 AI 分区页面：基础分区无结果
  await page.locator('#localsearch-input').fill('单独')
  await expect(page.locator('.VPLocalSearchBox .no-results')).toBeVisible({ timeout: 10_000 })
  await page.keyboard.press('Escape')

  await page.goto('/ai/')
  await page.getByRole('button', { name: '搜索文档' }).click()
  await page.locator('#localsearch-input').fill('安装')
  const aiResults = page.locator('.VPLocalSearchBox .result')
  await expect(aiResults.first()).toBeVisible({ timeout: 10_000 })
  const aiHrefs = await aiResults.evaluateAll((links) =>
    links.map((link) => link.getAttribute('href') ?? ''),
  )
  expect(aiHrefs.length).toBeGreaterThan(0)
  for (const href of aiHrefs) expect(href.startsWith('/ai/')).toBe(true)
  // 基础独有词在 AI 分区无结果
  await page.locator('#localsearch-input').fill('FitButton')
  await expect(page.locator('.VPLocalSearchBox .no-results')).toBeVisible({ timeout: 10_000 })
})

test('分类隔离回归：AI 侧栏无基础项，基础侧栏与总览无 AI 项', async ({ page }) => {
  await page.goto('/ai/')
  const aiSidebar = page.locator('.VPSidebar')
  await expect(aiSidebar).not.toContainText('FitConfigProvider')
  const aiLinks = await aiSidebar
    .locator('a')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''))
  expect(aiLinks.length).toBeGreaterThan(0)
  for (const href of aiLinks) expect(href.startsWith('/ai/')).toBe(true)

  await page.goto('/components/')
  const componentsSidebar = page.locator('.VPSidebar')
  await expect(componentsSidebar).toContainText('FitConfigProvider')
  await expect(componentsSidebar).not.toContainText('FitAi')
  const componentLinks = await componentsSidebar
    .locator('a')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''))
  expect(componentLinks.length).toBeGreaterThan(0)
  for (const href of componentLinks) expect(href.startsWith('/ai/')).toBe(false)
  // 基础总览正文不得出现 AI 组件（隔离验收）
  await expect(page.locator('.VPDoc')).not.toContainText('FitAi')
})

test('安装页代码块复制：按钮进入 copied 态且剪贴板文本正确', async ({ page, browserName }) => {
  await page.goto('/ai/installation')
  const firstBlock = page.locator('.VPDoc div[class*="language-"]').first()
  const copyButton = firstBlock.locator('> button.copy')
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
  expect(copied).toContain('pnpm add @geniusmanyxh/fit-ai')

  // copied 态 2s 后自动复位
  await expect(copyButton).not.toHaveClass(/copied/, { timeout: 5_000 })
})
