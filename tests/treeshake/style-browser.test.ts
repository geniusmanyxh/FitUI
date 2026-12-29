import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { closePage, collectStyles, openStaticPage, setTheme } from '../package/browser-harness'
import { countOccurrences, v2Root } from '../package/helpers'
import { appDir, buildScenario, ensureInstalled } from './real-consumer'

const THEME_MARKER = '--fit-teal-600:'
const BROWSER_PORT = Number(process.env.FIT_CONSUMER_BROWSER_PORT ?? 5385)
const SCREENSHOT_DIR = resolve(v2Root, 'node_modules/.cache/u02-style-browser')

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

async function openPage(selectors: string[]) {
  return openStaticPage({
    distDir: resolve(appDir, 'dist'),
    port: BROWSER_PORT,
    selectors,
    screenshotDir: SCREENSHOT_DIR,
  })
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

    mkdirSync(SCREENSHOT_DIR, { recursive: true })
    const session = await openPage([
      '.fit-button',
      '.fit-table',
      '.fit-checkbox__box',
      '.fit-empty',
      '.fit-loading--cover',
    ])
    const { page } = session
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
      await closePage(session)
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

    mkdirSync(SCREENSHOT_DIR, { recursive: true })
    const session = await openPage([
      '.fit-ai-chat',
      '.fit-ai-bubble-list',
      '.fit-ai-bubble',
      '.fit-ai-markdown',
      '.fit-ai-markdown__pre',
      '.fit-ai-sender',
      '.fit-ai-prompts',
    ])
    const { page } = session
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
      await closePage(session)
    }
  }, 480_000)
})
