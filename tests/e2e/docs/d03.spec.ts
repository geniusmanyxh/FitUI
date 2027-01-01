import { spawn, spawnSync, type ChildProcess } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from '../../../internal/testing/src/playwright/index'

// D03 总览验收：组件链接可达 / 子组件锚点 / 分区搜索限定 / 分类隔离回归。
// 文档站自行 build + preview，Playground 演示用 route 假页面按协议应答。
// 端口偏差：任务卡指定 5357，但本机该端口被 Windows http.sys（WSD，PID 4）
// 保留（bind 返回 EACCES）；5358 为 D04 分配预览端口（AGENTS.md 端口表），
// 为避免远期互撞改用未分配的 5356。详见 D03-report.md。

const repoRoot = fileURLToPath(new URL('../../..', import.meta.url))
const DOCS_PORT = Number(process.env.FIT_DOCS_PREVIEW_PORT ?? 5356)
const DOCS_URL = `http://localhost:${DOCS_PORT}`

// 期望清单直接消费生成产物 manifest.json（禁手写重复清单）。
const manifest = JSON.parse(
  readFileSync(join(repoRoot, 'packages', 'ui', 'src', 'generated', 'manifest.json'), 'utf-8'),
) as { components: { name: string; docs: string }[] }

test.use({ baseURL: DOCS_URL })

let previewProcess: ChildProcess | null = null

// 假 Playground 演示页：按 ADR-003 协议回 ready，避免总览页演示壳进入超时错误态。
const demoHtml = `<!doctype html>
<html><body><script>
const url = new URL(location.href)
const parentOrigin = url.searchParams.get('parentOrigin')
const id = decodeURIComponent(url.pathname.split('/demo/')[1])
window.parent.postMessage({ source: 'fit-demo', version: 1, id, type: 'demo:ready', height: 120 }, parentOrigin)
</script></body></html>`

test.beforeAll(async () => {
  // build + preview 需要比默认 30s 更长的钩子预算。
  test.setTimeout(240_000)
  // 端口已被占用时直接失败，避免在残留旧服务 / 旧产物上静默运行。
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

test.beforeEach(async ({ page }) => {
  await page.route('**/demo/**', (route) =>
    route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: demoHtml }),
  )
})

test('总览：组件链接与生成清单一致且逐个可达，子组件锚点真实存在', async ({ page }) => {
  await page.goto('/components/')
  const hrefs = await page
    .locator('.VPDoc a[href^="/components/"]')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''))
  // 排除安装指引链接（markdown 链接会被 VitePress 归一化补 .html）后，
  // 总览组件链接的目标页集合必须与 manifest 完全一致。
  const componentLinks = hrefs.filter(
    (href) => href.split('#')[0].replace(/\.html$/, '') !== '/components/installation',
  )
  const linkedPages = new Set(componentLinks.map((href) => href.split('#')[0]))
  const expectedPages = new Set(manifest.components.map((component) => `/${component.docs}`))
  expect(linkedPages).toEqual(expectedPages)

  // 逐页请求确认可达（HTTP 200 且含组件名标题），锚点链接确认目标 id 真实存在。
  const pageHtml = new Map<string, string>()
  for (const path of linkedPages) {
    const response = await page.request.get(DOCS_URL + path)
    expect(response.ok(), `${path} 应可达`).toBe(true)
    pageHtml.set(path, await response.text())
  }
  for (const component of manifest.components) {
    expect(pageHtml.get(`/${component.docs}`), `${component.docs} 应含组件名`).toContain(
      component.name,
    )
  }
  const anchorLinks = componentLinks.filter((href) => href.includes('#'))
  expect(anchorLinks.length).toBeGreaterThan(0)
  for (const href of anchorLinks) {
    const [path, anchor] = href.split('#')
    expect(pageHtml.get(path), `${href} 锚点应存在`).toContain(`id="${anchor}"`)
  }

  // 浏览器内真实点击一个子组件锚点链接，验证路由跳转后目标标题可见。
  const [firstPath, firstAnchor] = anchorLinks[0].split('#')
  await page.locator(`.VPDoc a[href="${anchorLinks[0]}"]`).click()
  await expect(page).toHaveURL(new RegExp(`${firstPath}(\\.html)?#${firstAnchor}`))
  await expect(page.locator(`[id="${firstAnchor}"]`)).toBeVisible()
})

test('搜索限定：基础分区结果全部位于 /components/，AI 独有词无结果', async ({ page }) => {
  await page.goto('/components/')
  await page.getByRole('button', { name: '搜索文档' }).click()
  await page.locator('#localsearch-input').fill('安装')
  const results = page.locator('.VPLocalSearchBox .result')
  await expect(results.first()).toBeVisible({ timeout: 10_000 })
  const resultHrefs = await results.evaluateAll((links) =>
    links.map((link) => link.getAttribute('href') ?? ''),
  )
  expect(resultHrefs.length).toBeGreaterThan(0)
  for (const href of resultHrefs) expect(href.startsWith('/components/')).toBe(true)

  // “单独”仅出现在 AI 分区页面（CJK 分词后仍是 AI 独有词元）
  await page.locator('#localsearch-input').fill('单独')
  await expect(page.locator('.VPLocalSearchBox .no-results')).toBeVisible({ timeout: 10_000 })
})

test('搜索限定：AI 分区结果全部位于 /ai/', async ({ page }) => {
  await page.goto('/ai/')
  await page.getByRole('button', { name: '搜索文档' }).click()
  await page.locator('#localsearch-input').fill('单独')
  const results = page.locator('.VPLocalSearchBox .result')
  await expect(results.first()).toBeVisible({ timeout: 10_000 })
  const resultHrefs = await results.evaluateAll((links) =>
    links.map((link) => link.getAttribute('href') ?? ''),
  )
  expect(resultHrefs.length).toBeGreaterThan(0)
  for (const href of resultHrefs) expect(href.startsWith('/ai/')).toBe(true)
})

test('分类隔离回归：基础侧栏与总览无 AI 项，AI 侧栏无基础项', async ({ page }) => {
  await page.goto('/components/')
  const componentsSidebar = page.locator('.VPSidebar')
  await expect(componentsSidebar).toContainText('FitConfigProvider')
  await expect(componentsSidebar).not.toContainText('FitAi')
  const componentLinks = await componentsSidebar
    .locator('a')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''))
  expect(componentLinks.length).toBeGreaterThan(0)
  for (const href of componentLinks) expect(href.startsWith('/ai/')).toBe(false)
  // 总览正文不得出现 AI 组件（隔离验收）
  await expect(page.locator('.VPDoc')).not.toContainText('FitAi')

  await page.goto('/ai/')
  const aiSidebar = page.locator('.VPSidebar')
  await expect(aiSidebar).not.toContainText('FitConfigProvider')
  const aiLinks = await aiSidebar
    .locator('a')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''))
  expect(aiLinks.length).toBeGreaterThan(0)
  for (const href of aiLinks) expect(href.startsWith('/ai/')).toBe(true)
})
