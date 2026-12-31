import { spawn, spawnSync, type ChildProcess } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { expect, expectAccessible, test } from '../../../internal/testing/src/playwright/index'
import type { Frame, Page } from '@playwright/test'

// D05 主题编辑器验收：品牌色 / 明暗 / 尺寸 / 圆角 / 重置 / 复制 / 导出 / Dialog 浮层 /
// 移动端无水平溢出 / a11y。预览走真实 playground（webServer），不 route 假演示。
// docs 产物由 global-setup.ts 一次性构建（Q01），此处仅启动 preview。
// 预览端口 5359 为 D05 分配（任务卡 ports.docs_preview）。

const repoRoot = fileURLToPath(new URL('../../..', import.meta.url))
const DOCS_PORT = Number(process.env.FIT_DOCS_PREVIEW_PORT ?? 5359)
const DOCS_URL = `http://localhost:${DOCS_PORT}`
// 与 internal/testing config 同源：playground webServer 端口
const PLAYGROUND_URL = `http://localhost:${Number(process.env.FIT_TEST_PORT ?? 5303)}`
const EDITOR_PATH = '/theme/editor.html'

const DEMO_IDS = [
  'core/button/basic',
  'core/input/basic',
  'core/card/basic',
  'core/dialog/basic',
  'core/table/basic',
] as const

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
  // 五演示 iframe 冷加载 + 协议往返可能超过默认 30s 测试预算
  test.setTimeout(120_000)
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
  // DemoFrame 经 window.__FIT_DEMO_BASE__ 指向真实 playground webServer
  await page.addInitScript((base: string) => {
    ;(window as unknown as { __FIT_DEMO_BASE__: string }).__FIT_DEMO_BASE__ = base
  }, PLAYGROUND_URL)
})

/** 打开编辑器并等五个演示全部 ready（父侧 data-status 由协议 demo:ready 驱动）。 */
async function gotoEditor(page: Page) {
  await page.goto(EDITOR_PATH)
  for (const id of DEMO_IDS) {
    await expect(page.locator(`.fit-demo-frame[data-demo="${id}"]`)).toHaveAttribute(
      'data-status',
      'ready',
      { timeout: 30_000 },
    )
  }
  // Chromium 节流视口外的跨源 iframe：background-color 带 transition，offscreen 时
  // 动画帧不推进，计算样式停在旧值（laptop-1280 / mobile-390 实测，变量本身已更新）。
  // 禁用演示内过渡/动画做确定性稳定化，断言仍是最终计算样式。
  for (const id of DEMO_IDS) {
    await demoFrame(page, id).addStyleTag({
      content:
        '*, *::before, *::after { transition: none !important; animation: none !important; }',
    })
  }
}

/** 仅打开编辑器控制面板（复制 / 导出等不依赖演示就绪的用例）。 */
async function gotoEditorControls(page: Page) {
  await page.goto(EDITOR_PATH)
  await expect(page.getByTestId('theme-editor-copy')).toBeVisible()
}

function demoFrame(page: Page, id: string): Frame {
  const frame = page.frames().find((f) => f.url().includes(`/demo/${id}`))
  expect(frame, `演示 ${id} 的 iframe 应存在`).toBeTruthy()
  return frame!
}

function computedStyle(frame: Frame, selector: string, prop: string) {
  return frame
    .locator(selector)
    .first()
    .evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), prop)
}

test('品牌色调整：预览 iframe 计算样式实时变化（跨 frame 断言）', async ({ page }) => {
  await gotoEditor(page)
  const buttonFrame = demoFrame(page, 'core/button/basic')
  // 默认品牌色不覆盖变量：light 语义默认 #0f766e
  await expect
    .poll(() => computedStyle(buttonFrame, '.fit-button--primary', 'background-color'))
    .toBe('rgb(15, 118, 110)')

  await page.getByTestId('theme-editor-preset-0369a1').click()
  await expect
    .poll(() => computedStyle(buttonFrame, '.fit-button--primary', 'background-color'))
    .toBe('rgb(3, 105, 161)')
  // 变量集经 update-props style 落到演示根：按钮继承自定义品牌变量
  expect(
    (await computedStyle(buttonFrame, '.fit-button--primary', '--fit-color-primary')).trim(),
  ).toBe('#0369a1')
  // 取色器与预设同步
  await expect(page.getByTestId('theme-editor-color')).toHaveValue('#0369a1')
})

test('明暗切换：五演示 data-fit-theme 同步，默认品牌跟随 dark 语义', async ({ page }) => {
  await gotoEditor(page)
  const buttonFrame = demoFrame(page, 'core/button/basic')

  await page.getByTestId('theme-editor-mode-dark').click()
  for (const id of DEMO_IDS) {
    const frame = demoFrame(page, id)
    await expect
      .poll(() => frame.evaluate(() => document.documentElement.getAttribute('data-fit-theme')))
      .toBe('dark')
  }
  // 默认品牌色在 dark 下跟随语义默认 primary #2dd4bf
  await expect
    .poll(() => computedStyle(buttonFrame, '.fit-button--primary', 'background-color'))
    .toBe('rgb(45, 212, 191)')
  await expect(page.getByTestId('theme-editor-css')).toContainText("[data-fit-theme='dark']")

  await page.getByTestId('theme-editor-mode-light').click()
  await expect
    .poll(() => buttonFrame.evaluate(() => document.documentElement.getAttribute('data-fit-theme')))
    .toBe('light')
  await expect
    .poll(() => computedStyle(buttonFrame, '.fit-button--primary', 'background-color'))
    .toBe('rgb(15, 118, 110)')
})

test('尺寸与圆角：控件高度 28/36/44，圆角组联动（按钮 md / 卡片 card）', async ({ page }) => {
  await gotoEditor(page)
  const buttonFrame = demoFrame(page, 'core/button/basic')
  const cardFrame = demoFrame(page, 'core/card/basic')

  await page.getByTestId('theme-editor-size').selectOption('lg')
  await expect.poll(() => computedStyle(buttonFrame, '.fit-button--primary', 'height')).toBe('44px')
  await page.getByTestId('theme-editor-size').selectOption('sm')
  await expect.poll(() => computedStyle(buttonFrame, '.fit-button--primary', 'height')).toBe('28px')
  await page.getByTestId('theme-editor-size').selectOption('md')
  await expect.poll(() => computedStyle(buttonFrame, '.fit-button--primary', 'height')).toBe('36px')

  // range 不支持 fill：键盘 ArrowRight×4（6→10）
  const radius = page.getByTestId('theme-editor-radius')
  await radius.focus()
  for (let i = 0; i < 4; i++) await radius.press('ArrowRight')
  await expect(radius).toHaveValue('10')
  await expect
    .poll(() => computedStyle(buttonFrame, '.fit-button--primary', 'border-radius'))
    .toBe('10px')
  await expect.poll(() => computedStyle(cardFrame, '.fit-card', 'border-radius')).toBe('14px')
})

test('重置主题：恢复默认变量并同步预览与控件', async ({ page }) => {
  await gotoEditor(page)
  const buttonFrame = demoFrame(page, 'core/button/basic')

  await page.getByTestId('theme-editor-preset-b91c1c').click()
  await page.getByTestId('theme-editor-size').selectOption('lg')
  const radius = page.getByTestId('theme-editor-radius')
  await radius.focus()
  await radius.press('ArrowRight')
  await expect
    .poll(() => computedStyle(buttonFrame, '.fit-button--primary', 'background-color'))
    .toBe('rgb(185, 28, 28)')

  await page.getByTestId('theme-editor-reset').click()
  await expect
    .poll(() => computedStyle(buttonFrame, '.fit-button--primary', 'background-color'))
    .toBe('rgb(15, 118, 110)')
  await expect.poll(() => computedStyle(buttonFrame, '.fit-button--primary', 'height')).toBe('36px')
  await expect
    .poll(() => computedStyle(buttonFrame, '.fit-button--primary', 'border-radius'))
    .toBe('6px')
  await expect(page.getByTestId('theme-editor-color')).toHaveValue('#0f766e')
  await expect(page.getByTestId('theme-editor-size')).toHaveValue('md')
  await expect(radius).toHaveValue('6')
  await expect(page.getByTestId('theme-editor-css')).toContainText(':root,')
})

test('复制 CSS Variables：剪贴板文本与预览一致，copied 态自动复位', async ({
  page,
  browserName,
}) => {
  await gotoEditorControls(page)
  await page.getByTestId('theme-editor-preset-0369a1').click()
  const expectedCss = (await page.getByTestId('theme-editor-css').textContent()) ?? ''
  expect(expectedCss).toContain('--fit-color-primary: #0369a1;')

  const copyButton = page.getByTestId('theme-editor-copy')
  await copyButton.click()
  await expect(copyButton).toHaveText('已复制')

  // 实证复制文本：chromium 读真实剪贴板，其余浏览器读 writeText 记录桩
  const copied =
    browserName === 'chromium'
      ? await page.evaluate(() => navigator.clipboard.readText())
      : await page.evaluate(() => {
          const texts = (window as unknown as { __copiedTexts: string[] }).__copiedTexts
          return texts[texts.length - 1] ?? ''
        })
  // Windows Chromium 剪贴板读回会在每行末尾补空格（CF_UNICODETEXT 转换 quirk）：
  // 比较前统一去除行尾空白与 CRLF 差异，内容本身须逐行一致。
  const normalize = (text: string) =>
    text
      .replace(/\r\n/g, '\n')
      .split('\n')
      .map((line) => line.replace(/\s+$/, ''))
      .join('\n')
      .trim()
  expect(normalize(copied)).toBe(normalize(expectedCss))

  // copied 态 1.5s 后自动复位
  await expect(copyButton).toHaveText('复制 CSS Variables', { timeout: 5_000 })
})

test('复制失败降级：clipboard 拒绝时按钮短暂提示「复制失败」', async ({ page }) => {
  // 拒绝桩注册在 beforeEach 桩之后，覆盖 navigator.clipboard
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: () => Promise.reject(new Error('denied')) },
    })
  })
  await gotoEditorControls(page)
  const copyButton = page.getByTestId('theme-editor-copy')
  await copyButton.click()
  await expect(copyButton).toHaveText('复制失败')
  await expect(copyButton).toHaveText('复制 CSS Variables', { timeout: 5_000 })
})

test('导出主题 CSS：下载事件、文件名含模式、内容与预览一致', async ({ page }) => {
  await gotoEditorControls(page)
  await page.getByTestId('theme-editor-mode-dark').click()
  await page.getByTestId('theme-editor-preset-0369a1').click()

  const darkDownload = page.waitForEvent('download')
  await page.getByTestId('theme-editor-export').click()
  const dark = await darkDownload
  expect(dark.suggestedFilename()).toBe('fit-theme-dark.css')
  const darkPath = await dark.path()
  const darkCss = readFileSync(darkPath, 'utf-8')
  expect(darkCss).toContain("[data-fit-theme='dark']")
  expect(darkCss).toContain('--fit-color-primary: #0369a1;')

  await page.getByTestId('theme-editor-mode-light').click()
  const lightDownload = page.waitForEvent('download')
  await page.getByTestId('theme-editor-export').click()
  const light = await lightDownload
  expect(light.suggestedFilename()).toBe('fit-theme-light.css')
  const lightCss = readFileSync(await light.path(), 'utf-8')
  expect(lightCss).toContain(':root,')
  expect(lightCss).toContain('--fit-color-primary: #0369a1;')
})

test('Dialog 预览：演示内按钮触发，品牌色经 primaryColor 到达 Teleport 浮层', async ({ page }) => {
  await gotoEditor(page)
  await page.getByTestId('theme-editor-preset-0369a1').click()
  const dialogFrame = demoFrame(page, 'core/dialog/basic')

  await dialogFrame.getByTestId('dlg-basic-open').click()
  const panel = dialogFrame.getByTestId('dlg-basic')
  await expect(panel).toBeVisible()
  // 浮层脱离演示根 style 作用域：品牌色经 FitConfigProvider primaryColor → teleportProps
  await expect
    .poll(() => computedStyle(dialogFrame, '.fit-dialog__confirm', 'background-color'))
    .toBe('rgb(3, 105, 161)')
})

test('响应式与无障碍：页面无整体水平溢出，编辑器无 serious/critical 违规', async ({ page }) => {
  await gotoEditor(page)
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  )
  expect(overflow).toBeLessThanOrEqual(1)
  await expectAccessible(page, { include: ['.fit-theme-editor'] })
})
