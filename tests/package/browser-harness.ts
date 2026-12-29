// U05 消费侧浏览器验证共享夹具：静态服务 + Playwright Chromium 启动（含已安装浏览器回退）、
// 页面错误收集、明暗主题切换、计算样式采集。供 style-browser 与 U05 交互验收复用。
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import { extname, join, resolve } from 'node:path'
import { v2Root } from './helpers'

export interface PlaywrightPage {
  goto(url: string): Promise<unknown>
  waitForSelector(
    selector: string,
    options?: { timeout?: number; state?: 'attached' | 'visible' | 'hidden' },
  ): Promise<unknown>
  click(selector: string, options?: { timeout?: number }): Promise<void>
  fill(selector: string, value: string): Promise<void>
  press(selector: string, key: string): Promise<void>
  textContent(selector: string): Promise<string | null>
  getAttribute(selector: string, name: string): Promise<string | null>
  waitForFunction<T>(
    fn: (arg: T) => boolean,
    arg: T,
    options?: { timeout?: number },
  ): Promise<unknown>
  evaluate<T>(fn: () => T): Promise<T>
  evaluate<T, A>(fn: (arg: A) => T, arg: A): Promise<T>
  screenshot(options: { path: string; fullPage?: boolean }): Promise<Buffer>
  mouse: { move(x: number, y: number): Promise<void> }
  on(event: 'pageerror', handler: (error: Error) => void): void
  on(event: 'console', handler: (message: { type(): string; text(): string }) => void): void
  close(): Promise<void>
}

export interface PlaywrightBrowser {
  newPage(options?: { viewport?: { width: number; height: number } }): Promise<PlaywrightPage>
  close(): Promise<void>
}

interface PlaywrightChromium {
  launch(options?: { headless?: boolean; executablePath?: string }): Promise<PlaywrightBrowser>
}

export interface ElementStyle {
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

export interface BrowserSession {
  browser: PlaywrightBrowser
  page: PlaywrightPage
  server: Server
  errors: string[]
}

const requireFromTesting = createRequire(resolve(v2Root, 'internal/testing/package.json'))
const { chromium } = requireFromTesting('@playwright/test') as { chromium: PlaywrightChromium }

export function findChromiumExecutable(): string | undefined {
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

export async function launchChromium(): Promise<PlaywrightBrowser> {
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

export function startStaticServer(rootDir: string, port: number): Promise<Server> {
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
        reject(new Error(`端口 ${port} 已被占用，无法启动消费侧浏览器验证服务`))
      } else {
        reject(error)
      }
    })
    server.listen(port, '127.0.0.1', () => resolvePromise(server))
  })
}

export function closeServer(server: Server): Promise<void> {
  return new Promise((resolvePromise, reject) => {
    server.close((error) => (error ? reject(error) : resolvePromise()))
  })
}

export async function disableMotion(page: PlaywrightPage): Promise<void> {
  await page.evaluate(() => {
    const style = document.createElement('style')
    style.textContent =
      '*, *::before, *::after { transition: none !important; animation: none !important; }'
    document.head.appendChild(style)
  })
}

export async function setTheme(page: PlaywrightPage, theme: 'light' | 'dark'): Promise<void> {
  await page.evaluate((mode) => {
    document.documentElement.setAttribute('data-fit-theme', mode)
  }, theme)
  await new Promise((resolvePromise) => setTimeout(resolvePromise, 50))
}

export async function collectStyles(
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

export async function openStaticPage(options: {
  distDir: string
  port: number
  selectors: string[]
  viewport?: { width: number; height: number }
  screenshotDir?: string
}): Promise<BrowserSession> {
  if (options.screenshotDir) mkdirSync(options.screenshotDir, { recursive: true })
  const server = await startStaticServer(options.distDir, options.port)
  let browser: PlaywrightBrowser | undefined
  try {
    browser = await launchChromium()
    const page = await browser.newPage({
      viewport: options.viewport ?? { width: 1280, height: 900 },
    })
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`))
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(`console: ${message.text()}`)
    })
    await page.goto(`http://127.0.0.1:${options.port}/`)
    for (const selector of options.selectors) {
      await page.waitForSelector(selector, { timeout: 15_000 })
    }
    await disableMotion(page)
    return { browser, page, server, errors }
  } catch (error) {
    if (browser) await browser.close()
    await closeServer(server)
    throw error
  }
}

export async function closePage(session: BrowserSession): Promise<void> {
  try {
    await session.page.close()
  } finally {
    try {
      await session.browser.close()
    } finally {
      await closeServer(session.server)
    }
  }
}

export async function waitForText(
  page: PlaywrightPage,
  selector: string,
  expected: string,
  timeout = 10_000,
): Promise<void> {
  await page.waitForFunction(
    (arg) => (document.querySelector(arg.selector)?.textContent ?? '').trim() === arg.expected,
    { selector, expected },
    { timeout },
  )
}

export async function waitForCount(
  page: PlaywrightPage,
  selector: string,
  expected: number,
  timeout = 10_000,
): Promise<void> {
  await page.waitForFunction(
    (arg) => document.querySelectorAll(arg.selector).length === arg.expected,
    { selector, expected },
    { timeout },
  )
}
