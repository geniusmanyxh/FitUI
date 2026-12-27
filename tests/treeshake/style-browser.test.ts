import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import { extname, join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { countOccurrences, v2Root } from '../package/helpers'
import { appDir, buildScenario, ensureInstalled } from './real-consumer'

const THEME_MARKER = '--fit-teal-600:'
const BROWSER_PORT = 5382
const SCREENSHOT_DIR = resolve(v2Root, 'node_modules/.cache/u02-style-browser')

interface PlaywrightPage {
  goto(url: string): Promise<unknown>
  waitForSelector(selector: string, options?: { timeout?: number }): Promise<unknown>
  evaluate<T>(fn: () => T): Promise<T>
  evaluate<T, A>(fn: (arg: A) => T, arg: A): Promise<T>
  screenshot(options: { path: string; fullPage?: boolean }): Promise<Buffer>
  close(): Promise<void>
}

interface PlaywrightBrowser {
  newPage(options?: { viewport?: { width: number; height: number } }): Promise<PlaywrightPage>
  close(): Promise<void>
}

interface PlaywrightChromium {
  launch(options?: { headless?: boolean; executablePath?: string }): Promise<PlaywrightBrowser>
}

interface ElementStyle {
  display: string
  height: string
  width: string
  backgroundColor: string
  color: string
  borderColor: string
  borderStyle: string
  paddingTop: string
  position: string
  flexDirection: string
  flexWrap: string
  fontFamily: string
  lineHeight: string
}

const requireFromTesting = createRequire(resolve(v2Root, 'internal/testing/package.json'))
const { chromium } = requireFromTesting('@playwright/test') as { chromium: PlaywrightChromium }

function findChromiumExecutable(): string | undefined {
  const browsersDir =
    process.env.PLAYWRIGHT_BROWSERS_PATH ??
    (process.platform === 'win32'
      ? join(process.env.LOCALAPPDATA ?? join(homedir(), 'AppData/Local'), 'ms-playwright')
      : process.platform === 'darwin'
        ? join(homedir(), 'Library/Caches/ms-playwright')
        : join(homedir(), '.cache/ms-playwright'))
  if (!existsSync(browsersDir)) return undefined
  const entries = readdirSync(browsersDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && /^chromium(_headless_shell)?-\d+$/.test(entry.name))
    .map((entry) => entry.name)
    .sort((a, b) => {
      const na = Number(a.split('-').pop())
      const nb = Number(b.split('-').pop())
      return nb - na
    })
  for (const name of entries) {
    const base = join(browsersDir, name)
    const candidates =
      process.platform === 'win32'
        ? name.startsWith('chromium_headless_shell')
          ? [join(base, 'chrome-headless-shell-win64', 'chrome-headless-shell.exe')]
          : [join(base, 'chrome-win64', 'chrome.exe'), join(base, 'chrome-win', 'chrome.exe')]
        : process.platform === 'darwin'
          ? [join(base, 'chrome-mac', 'Chromium.app', 'Contents', 'MacOS', 'Chromium')]
          : name.startsWith('chromium_headless_shell')
            ? [join(base, 'chrome-headless-shell-linux64', 'chrome-headless-shell')]
            : [join(base, 'chrome-linux64', 'chrome'), join(base, 'chrome-linux', 'chrome')]
    for (const candidate of candidates) {
      if (existsSync(candidate)) return candidate
    }
  }
  return undefined
}

async function launchChromium(): Promise<PlaywrightBrowser> {
  try {
    return await chromium.launch({ headless: true })
  } catch (error) {
    const executablePath = findChromiumExecutable()
    if (!executablePath) throw error
    return await chromium.launch({ headless: true, executablePath })
  }
}

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json; charset=utf-8',
}

function startStaticServer(rootDir: string, port: number): Promise<Server> {
  const resolvedRoot = resolve(rootDir)
  return new Promise((resolvePromise, reject) => {
    const server = createServer((req, res) => {
      const urlPath = (req.url ?? '/').split('?')[0] ?? '/'
      const relativePath = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '')
      const file = resolve(resolvedRoot, relativePath)
      if (!file.startsWith(resolvedRoot) || !existsSync(file) || !statSync(file).isFile()) {
        res.statusCode = 404
        res.end('not found')
        return
      }
      res.setHeader('Content-Type', MIME[extname(file)] ?? 'application/octet-stream')
      res.end(readFileSync(file))
    })
    server.once('error', (error: NodeJS.ErrnoException) => {
      if (error.code === 'EADDRINUSE') {
        reject(new Error(`端口 ${port} 已被占用，无法启动样式浏览器验证服务`))
      } else {
        reject(error)
      }
    })
    server.listen(port, '127.0.0.1', () => resolvePromise(server))
  })
}

function closeServer(server: Server): Promise<void> {
  return new Promise((resolvePromise, reject) => {
    server.close((error) => (error ? reject(error) : resolvePromise()))
  })
}

const uiApp = [
  '<script setup lang="ts" vapor>',
  "import { FitButton } from '@geniusmanyxh/fit-ui/button'",
  "import { FitTable, type FitTableColumn, type FitTableRow } from '@geniusmanyxh/fit-ui/table'",
  '',
  'const columns: FitTableColumn[] = [',
  "  { type: 'selection', key: 'selection' },",
  "  { key: 'name', label: '名称' },",
  "  { key: 'score', label: '分数' },",
  ']',
  'const rows: FitTableRow[] = [',
  "  { id: 1, name: '甲', score: 90 },",
  "  { id: 2, name: '乙', score: 80 },",
  ']',
  'const emptyRows: FitTableRow[] = []',
  '</script>',
  '',
  '<template>',
  '  <main class="u02-browser-app">',
  '    <section data-testid="button-section">',
  '      <FitButton>按钮</FitButton>',
  '    </section>',
  '    <section data-testid="table-section">',
  '      <div data-testid="table-normal">',
  '        <FitTable :columns="columns" :data="rows" row-key="id" />',
  '      </div>',
  '      <div data-testid="table-empty">',
  '        <FitTable :columns="columns" :data="emptyRows" row-key="id" />',
  '      </div>',
  '      <div data-testid="table-loading">',
  '        <FitTable :columns="columns" :data="rows" row-key="id" loading />',
  '      </div>',
  '    </section>',
  '  </main>',
  '</template>',
  '',
].join('\n')

const aiApp = [
  '<script setup lang="ts" vapor>',
  "import { ref } from 'vue'",
  "import { FitAiChat } from '@geniusmanyxh/fit-ai/chat'",
  "import type { FitAiMessage, FitAiPrompt } from '@geniusmanyxh/fit-ai'",
  '',
  'const messages: FitAiMessage[] = [',
  "  { id: 'm1', role: 'user', content: '你好', status: 'completed' },",
  "  { id: 'm2', role: 'assistant', content: '## 标题\\n\\n这是 **Markdown** 内容\\n\\n```text\\nconst a = 1\\n```', status: 'completed' },",
  ']',
  "const prompts: FitAiPrompt[] = [{ id: 'p1', label: '总结一下', content: '请总结', description: '生成摘要' }]",
  "const input = ref('')",
  '</script>',
  '',
  '<template>',
  '  <main class="u02-browser-app" style="height: 420px">',
  '    <FitAiChat v-model="input" :items="messages" :prompts="prompts" />',
  '  </main>',
  '</template>',
  '',
].join('\n')

async function collectStyles(
  page: PlaywrightPage,
  selectors: Record<string, string>,
): Promise<Record<string, ElementStyle>> {
  return page.evaluate((entries) => {
    const result: Record<string, ElementStyle> = {}
    for (const [key, selector] of Object.entries(entries)) {
      const element = document.querySelector(selector)
      if (!element) throw new Error(`缺少元素 ${selector}`)
      const style = getComputedStyle(element)
      result[key] = {
        display: style.display,
        height: style.height,
        width: style.width,
        backgroundColor: style.backgroundColor,
        color: style.color,
        borderColor: style.borderColor,
        borderStyle: style.borderStyle,
        paddingTop: style.paddingTop,
        position: style.position,
        flexDirection: style.flexDirection,
        flexWrap: style.flexWrap,
        fontFamily: style.fontFamily,
        lineHeight: style.lineHeight,
      }
    }
    return result
  }, selectors)
}

async function setTheme(page: PlaywrightPage, theme: 'light' | 'dark'): Promise<void> {
  await page.evaluate((mode) => {
    document.documentElement.setAttribute('data-fit-theme', mode)
  }, theme)
  await new Promise((resolve) => setTimeout(resolve, 50))
}

async function disableMotion(page: PlaywrightPage): Promise<void> {
  await page.evaluate(() => {
    const style = document.createElement('style')
    style.textContent =
      '*, *::before, *::after { transition: none !important; animation: none !important; }'
    document.head.appendChild(style)
  })
}

async function openPage(
  selectors: string[],
): Promise<{ browser: PlaywrightBrowser; page: PlaywrightPage; server: Server }> {
  mkdirSync(SCREENSHOT_DIR, { recursive: true })
  const server = await startStaticServer(resolve(appDir, 'dist'), BROWSER_PORT)
  let browser: PlaywrightBrowser | undefined
  try {
    browser = await launchChromium()
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
    await page.goto(`http://127.0.0.1:${BROWSER_PORT}/`)
    for (const selector of selectors) {
      await page.waitForSelector(selector, { timeout: 15_000 })
    }
    await disableMotion(page)
    return { browser, page, server }
  } catch (error) {
    if (browser) await browser.close()
    await closeServer(server)
    throw error
  }
}

async function closePage(
  browser: PlaywrightBrowser,
  page: PlaywrightPage,
  server: Server,
): Promise<void> {
  try {
    await page.close()
  } finally {
    try {
      await browser.close()
    } finally {
      await closeServer(server)
    }
  }
}

describe('按需样式浏览器验证（Playwright Chromium）', () => {
  it('UI 子路径：Button 36px、Table 选择框/空态/加载态，明暗主题计算样式与截图', async () => {
    ensureInstalled()
    const out = buildScenario(uiApp)
    expect(out.css).not.toContain('.fit-ai-')
    expect(out.css).not.toContain('.fit-dialog')
    expect(out.css).not.toContain('.fit-select')
    expect(out.css).not.toContain('.fit-code-block')
    expect(out.css).not.toContain('.fit-pagination')
    expect(countOccurrences(out.css, THEME_MARKER)).toBe(1)

    const { browser, page, server } = await openPage([
      '.fit-button',
      '.fit-table',
      '.fit-checkbox__box',
      '.fit-empty',
      '.fit-loading--cover',
    ])
    try {
      const selectors = {
        button: '.fit-button',
        table: '.fit-table',
        checkboxBox: '.fit-checkbox__box',
        empty: '.fit-empty',
        loading: '.fit-loading--cover',
        loadingContainer: '.fit-loading-container',
      }
      await setTheme(page, 'light')
      const light = await collectStyles(page, selectors)
      const lightToken = await page.evaluate(() =>
        getComputedStyle(document.documentElement)
          .getPropertyValue('--fit-control-height-md')
          .trim(),
      )
      expect(lightToken).toBe('36px')
      expect(light.button?.height).toBe('36px')
      expect(light.button?.display).toBe('inline-flex')
      expect(light.button?.backgroundColor).toBe('rgb(255, 255, 255)')
      expect(light.button?.color).toBe('rgb(24, 35, 34)')
      expect(light.table?.backgroundColor).toBe('rgb(255, 255, 255)')
      expect(light.table?.color).toBe('rgb(24, 35, 34)')
      expect(light.checkboxBox?.width).toBe('16px')
      expect(light.checkboxBox?.height).toBe('16px')
      expect(light.checkboxBox?.borderStyle).toBe('solid')
      expect(light.checkboxBox?.borderColor).toBe('rgb(100, 123, 121)')
      expect(light.empty?.display).toBe('flex')
      expect(light.empty?.flexDirection).toBe('column')
      expect(light.empty?.paddingTop).toBe('32px')
      expect(light.empty?.color).toBe('rgb(82, 101, 99)')
      expect(light.loading?.display).toBe('flex')
      expect(light.loading?.position).toBe('absolute')
      expect(light.loading?.color).toBe('rgb(15, 118, 110)')
      expect(light.loadingContainer?.position).toBe('relative')
      const lightShot = await page.screenshot({
        path: resolve(SCREENSHOT_DIR, 'ui-light.png'),
        fullPage: true,
      })
      expect(lightShot.byteLength).toBeGreaterThan(0)

      await setTheme(page, 'dark')
      const dark = await collectStyles(page, selectors)
      expect(dark.button?.height).toBe('36px')
      expect(dark.button?.backgroundColor).toBe('rgb(25, 30, 33)')
      expect(dark.button?.color).toBe('rgb(232, 239, 238)')
      expect(dark.table?.backgroundColor).toBe('rgb(25, 30, 33)')
      expect(dark.table?.color).toBe('rgb(232, 239, 238)')
      expect(dark.checkboxBox?.width).toBe('16px')
      expect(dark.checkboxBox?.height).toBe('16px')
      expect(dark.checkboxBox?.borderColor).toBe('rgb(101, 125, 123)')
      expect(dark.empty?.color).toBe('rgb(161, 177, 175)')
      expect(dark.loading?.color).toBe('rgb(45, 212, 191)')
      expect(dark.button?.backgroundColor).not.toBe(light.button?.backgroundColor)
      expect(dark.table?.backgroundColor).not.toBe(light.table?.backgroundColor)
      expect(dark.empty?.color).not.toBe(light.empty?.color)
      expect(dark.loading?.color).not.toBe(light.loading?.color)
      const darkShot = await page.screenshot({
        path: resolve(SCREENSHOT_DIR, 'ui-dark.png'),
        fullPage: true,
      })
      expect(darkShot.byteLength).toBeGreaterThan(0)
      expect(lightShot.equals(darkShot)).toBe(false)

      writeFileSync(
        resolve(SCREENSHOT_DIR, 'computed-styles-ui.json'),
        `${JSON.stringify({ light, dark }, null, 2)}\n`,
        'utf-8',
      )
    } finally {
      await closePage(browser, page, server)
    }
  }, 480_000)

  it('AI Chat 单独导入：消息区/输入区/提示词/Markdown，明暗主题计算样式与截图', async () => {
    ensureInstalled()
    const out = buildScenario(aiApp)
    expect(out.css).not.toContain('.fit-table')
    expect(out.css).not.toContain('.fit-button')
    expect(out.css).not.toContain('.fit-dialog')
    expect(out.css).not.toContain('.fit-checkbox')
    expect(out.css).not.toContain('.fit-empty')
    expect(out.css).not.toContain('.fit-loading')
    expect(countOccurrences(out.css, THEME_MARKER)).toBe(1)

    const { browser, page, server } = await openPage([
      '.fit-ai-chat',
      '.fit-ai-bubble-list',
      '.fit-ai-bubble',
      '.fit-ai-markdown',
      '.fit-ai-markdown__pre',
      '.fit-ai-sender',
      '.fit-ai-prompts',
    ])
    try {
      const selectors = {
        chat: '.fit-ai-chat',
        bubbleList: '.fit-ai-bubble-list',
        bubble: '.fit-ai-bubble',
        markdown: '.fit-ai-bubble--assistant .fit-ai-markdown',
        markdownPre: '.fit-ai-bubble--assistant .fit-ai-markdown__pre',
        sender: '.fit-ai-sender',
        senderBody: '.fit-ai-sender__body',
        prompts: '.fit-ai-prompts',
        promptsList: '.fit-ai-prompts__list',
        promptsItem: '.fit-ai-prompts__item',
      }
      await setTheme(page, 'light')
      const light = await collectStyles(page, selectors)
      expect(light.chat?.display).toBe('flex')
      expect(light.chat?.flexDirection).toBe('column')
      expect(light.chat?.backgroundColor).toBe('rgb(248, 250, 250)')
      expect(light.chat?.borderStyle).toBe('solid')
      expect(light.bubbleList?.display).toBe('flex')
      expect(light.bubbleList?.flexDirection).toBe('column')
      expect(light.bubble?.display).toBe('flex')
      expect(light.bubble?.color).toBe('rgb(24, 35, 34)')
      expect(light.markdown?.lineHeight).toBe('22px')
      expect(light.markdown?.fontFamily).toContain('system-ui')
      expect(light.markdownPre?.paddingTop).toBe('12px')
      expect(light.markdownPre?.borderStyle).toBe('solid')
      expect(light.markdownPre?.backgroundColor).toBe('rgb(248, 250, 250)')
      expect(light.sender?.display).toBe('block')
      expect(light.senderBody?.display).toBe('flex')
      expect(light.senderBody?.borderStyle).toBe('solid')
      expect(light.senderBody?.backgroundColor).toBe('rgb(255, 255, 255)')
      expect(light.prompts?.display).toBe('block')
      expect(light.promptsList?.display).toBe('flex')
      expect(light.promptsList?.flexWrap).toBe('wrap')
      expect(light.promptsItem?.backgroundColor).toBe('rgb(255, 255, 255)')
      const lightShot = await page.screenshot({
        path: resolve(SCREENSHOT_DIR, 'ai-light.png'),
        fullPage: true,
      })
      expect(lightShot.byteLength).toBeGreaterThan(0)

      await setTheme(page, 'dark')
      const dark = await collectStyles(page, selectors)
      expect(dark.chat?.backgroundColor).toBe('rgb(16, 20, 22)')
      expect(dark.chat?.color).toBe('rgb(232, 239, 238)')
      expect(dark.bubble?.color).toBe('rgb(232, 239, 238)')
      expect(dark.markdown?.color).toBe('rgb(232, 239, 238)')
      expect(dark.markdownPre?.backgroundColor).toBe('rgb(16, 20, 22)')
      expect(dark.senderBody?.backgroundColor).toBe('rgb(25, 30, 33)')
      expect(dark.promptsItem?.backgroundColor).toBe('rgb(25, 30, 33)')
      expect(dark.chat?.backgroundColor).not.toBe(light.chat?.backgroundColor)
      expect(dark.markdownPre?.backgroundColor).not.toBe(light.markdownPre?.backgroundColor)
      expect(dark.senderBody?.backgroundColor).not.toBe(light.senderBody?.backgroundColor)
      expect(dark.promptsItem?.backgroundColor).not.toBe(light.promptsItem?.backgroundColor)
      const darkShot = await page.screenshot({
        path: resolve(SCREENSHOT_DIR, 'ai-dark.png'),
        fullPage: true,
      })
      expect(darkShot.byteLength).toBeGreaterThan(0)
      expect(lightShot.equals(darkShot)).toBe(false)

      writeFileSync(
        resolve(SCREENSHOT_DIR, 'computed-styles-ai.json'),
        `${JSON.stringify({ light, dark }, null, 2)}\n`,
        'utf-8',
      )
    } finally {
      await closePage(browser, page, server)
    }
  }, 480_000)
})
