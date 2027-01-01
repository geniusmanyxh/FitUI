import { spawn, spawnSync, type ChildProcess } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import {
  disableAnimations,
  expect,
  expectAccessible,
  test,
} from '../../../internal/testing/src/playwright/index'

// Q04 文档站关键页无障碍审计（计划 13.6）：明暗两主题 axe 零 serious/critical。
// docs 产物在 beforeAll 自行 build + preview（d03 先例）：a11y-chromium 项目不触发
// global-setup 的 docs 构建（其仅对 e2e 项目生效）。
// 预览端口 5379：阶段 6 端口表（5366-5378）外的未分配端口，避免与 Q03/R01 互撞
// （D03 使用未分配 5356 的先例）；偏差在 Q04-report.md 披露。
// 演示 iframe 经 __FIT_DEMO_BASE__ 指向真实 playground 测试服务（d05 先例），
// 跨源 iframe 不在 axe 扫描范围内，壳层 ready/error 态纳入扫描。

const repoRoot = fileURLToPath(new URL('../../..', import.meta.url))
const DOCS_PORT = Number(process.env.FIT_DOCS_PREVIEW_PORT ?? 5379)
const DOCS_URL = `http://localhost:${DOCS_PORT}`
const PLAYGROUND_URL = `http://localhost:${Number(process.env.FIT_TEST_PORT ?? 5303)}`

const pages = [
  ['首页', '/'],
  ['快速开始', '/guide/quick-start.html'],
  ['基础组件总览', '/components/'],
  ['Button 文档页', '/components/button.html'],
  ['AI 组件总览', '/ai/'],
  ['主题编辑器', '/theme/editor.html'],
  ['组件状态矩阵', '/theme/states.html'],
  ['常见问题', '/guide/faq.html'],
  ['已知限制', '/guide/known-limitations.html'],
] as const

test.use({ baseURL: DOCS_URL })

let previewProcess: ChildProcess | null = null

test.beforeAll(async () => {
  // build + preview 需要比默认 30s 更长的钩子预算（d03 先例）。
  test.setTimeout(300_000)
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
    env: { ...process.env, LANG: 'en_US.UTF-8', LC_ALL: 'en_US.UTF-8' },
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
    // Windows 下 shell:true 产生进程树，必须 /T 连子进程一起结束（d05 先例）
    spawnSync('taskkill', ['/PID', String(previewProcess.pid), '/T', '/F'], { stdio: 'ignore' })
  } else {
    previewProcess.kill('SIGTERM')
  }
  previewProcess = null
})

for (const theme of ['light', 'dark'] as const) {
  for (const [name, path] of pages) {
    test(`文档站 ${name} ${theme} 无 serious/critical 无障碍违规`, async ({ page }) => {
      // 演示 iframe 含真实示例加载，放宽单测预算（d05 先例）
      test.setTimeout(120_000)
      await page.addInitScript(
        ([mode, base]) => {
          localStorage.setItem('vitepress-theme-appearance', mode!)
          ;(window as unknown as { __FIT_DEMO_BASE__: string }).__FIT_DEMO_BASE__ = base!
        },
        [theme, PLAYGROUND_URL] as const,
      )
      await page.goto(path)
      await expect(page.locator('html')).toHaveClass(theme === 'dark' ? /dark/ : /^(?!.*dark).*$/)
      // 等待全部演示壳离开 loading 中间态（ready/error 均为稳定态，c02 先例）；
      // loading 占位文本自身的对比度问题另行立案（见 Q04-a11y-audit.md），不在稳定态扫描中计入。
      await expect(page.locator('.fit-demo-frame[data-status="loading"]')).toHaveCount(0, {
        timeout: 60_000,
      })
      await disableAnimations(page)
      const results = await expectAccessible(page)
      const soft = results.violations.filter((v) => v.impact === 'minor' || v.impact === 'moderate')
      console.log(
        `[q04-audit] docs ${path} ${theme} serious/critical=0 minor/moderate=${JSON.stringify(
          soft.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length })),
        )}`,
      )
    })
  }
}
