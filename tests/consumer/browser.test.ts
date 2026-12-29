// U05 真实发布包浏览器渲染与交互验收（Playwright Chromium）：
// 独立消费项目 tarball 生产构建 → 真实浏览器渲染 → 交互（点击/输入/勾选/弹窗/排序/选择/AI 发送与提示词）
// → 明暗主题计算样式 → 截图；同时断言页面无 console/page 错误。
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  closePage,
  collectStyles,
  openStaticPage,
  setTheme,
  waitForCount,
  waitForText,
} from '../package/browser-harness'
import { countOccurrences, v2Root } from '../package/helpers'
import { appDir, buildScenario, ensureInstalled } from '../treeshake/real-consumer'

const THEME_MARKER = '--fit-teal-600:'
const BROWSER_PORT = Number(process.env.FIT_CONSUMER_BROWSER_PORT ?? 5385)
const SCREENSHOT_DIR = resolve(v2Root, 'node_modules/.cache/u05-consumer-browser')

const uiApp = [
  '<script setup lang="ts" vapor>',
  "import { ref } from 'vue'",
  "import { FitButton } from '@geniusmanyxh/fit-ui/button'",
  "import { FitCheckbox } from '@geniusmanyxh/fit-ui/checkbox'",
  "import { FitDialog } from '@geniusmanyxh/fit-ui/dialog'",
  "import { FitInput } from '@geniusmanyxh/fit-ui/input'",
  "import { FitTable, type FitTableColumn, type FitTableRow, type FitTableSortOrder } from '@geniusmanyxh/fit-ui/table'",
  '',
  'const clicks = ref(0)',
  "const text = ref('')",
  'const checked = ref(false)',
  'const dialogOpen = ref(false)',
  "const sortLog = ref('')",
  "const selectionLog = ref('')",
  'const columns: FitTableColumn[] = [',
  "  { type: 'selection', key: 'selection' },",
  "  { key: 'name', label: '名称', sortable: true },",
  "  { key: 'score', label: '分数', sortable: true },",
  ']',
  'const rows: FitTableRow[] = [',
  "  { id: 1, name: '甲', score: 90 },",
  "  { id: 2, name: '乙', score: 80 },",
  "  { id: 3, name: '丙', score: 70 },",
  ']',
  'function onSort(prop: string, order: FitTableSortOrder) {',
  '  sortLog.value = sortLog.value ? `${sortLog.value},${prop}:${order}` : `${prop}:${order}`',
  '}',
  'function onSelection(selection: FitTableRow[]) {',
  "  selectionLog.value = selection.map((row) => String(row.id)).join(',') || 'empty'",
  '}',
  '</script>',
  '',
  '<template>',
  '  <main class="u05-browser-app">',
  '    <section data-testid="button-section">',
  '      <FitButton data-testid="counter-button" @click="clicks += 1">点击 {{ clicks }}</FitButton>',
  '    </section>',
  '    <section data-testid="input-section">',
  '      <FitInput v-model="text" placeholder="输入" />',
  '      <output data-testid="input-value">{{ text }}</output>',
  '    </section>',
  '    <section data-testid="checkbox-section">',
  '      <FitCheckbox v-model="checked" label="同意" data-testid="agree-checkbox" />',
  '      <output data-testid="checkbox-value">{{ checked }}</output>',
  '    </section>',
  '    <section data-testid="dialog-section">',
  '      <FitButton data-testid="open-dialog" @click="dialogOpen = true">打开弹窗</FitButton>',
  '      <FitDialog v-model:open="dialogOpen" title="测试弹窗">',
  '        <p>弹窗内容</p>',
  '      </FitDialog>',
  '    </section>',
  '    <section data-testid="table-section">',
  '      <FitTable',
  '        :columns="columns"',
  '        :data="rows"',
  '        row-key="id"',
  '        highlight-current-row',
  '        @sort="onSort"',
  '        @selection-change="onSelection"',
  '      />',
  '      <output data-testid="sort-log">{{ sortLog }}</output>',
  '      <output data-testid="selection-log">{{ selectionLog }}</output>',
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
  'const items = ref<FitAiMessage[]>([',
  "  { id: 'm1', role: 'assistant', content: '你好，输入消息试试。', status: 'completed' },",
  '])',
  "const prompts: FitAiPrompt[] = [{ id: 'p1', label: '总结', content: '请总结', description: '生成摘要' }]",
  "const input = ref('')",
  "const submitted = ref('')",
  "const promptSelected = ref('')",
  'function onSubmit(text: string) {',
  '  submitted.value = text',
  '  items.value = [',
  '    ...items.value,',
  "    { id: `u-${items.value.length}`, role: 'user', content: text, status: 'completed' },",
  '  ]',
  "  input.value = ''",
  '}',
  'function onPromptSelect(item: FitAiPrompt) {',
  '  promptSelected.value = item.label',
  '}',
  '</script>',
  '',
  '<template>',
  '  <main class="u05-browser-app" style="height: 420px">',
  '    <FitAiChat',
  '      v-model="input"',
  '      :items="items"',
  '      :prompts="prompts"',
  '      @submit="onSubmit"',
  '      @prompt-select="onPromptSelect"',
  '    />',
  '    <output data-testid="submitted">{{ submitted }}</output>',
  '    <output data-testid="prompt-selected">{{ promptSelected }}</output>',
  '  </main>',
  '</template>',
  '',
].join('\n')

describe('真实发布包浏览器渲染与交互（Playwright Chromium）', () => {
  it('UI 子路径消费：点击/输入/勾选/弹窗/排序/选择/当前行与明暗主题', async () => {
    ensureInstalled()
    const out = buildScenario(uiApp)
    expect(out.css).toContain('.fit-button')
    expect(out.css).toContain('.fit-input')
    expect(out.css).toContain('.fit-checkbox')
    expect(out.css).toContain('.fit-dialog')
    expect(out.css).toContain('.fit-table')
    expect(out.css).toContain('.fit-empty')
    expect(out.css).toContain('.fit-loading')
    expect(out.css).not.toContain('.fit-ai-')
    expect(countOccurrences(out.css, THEME_MARKER)).toBe(1)

    mkdirSync(SCREENSHOT_DIR, { recursive: true })
    const session = await openStaticPage({
      distDir: resolve(appDir, 'dist'),
      port: BROWSER_PORT,
      selectors: [
        '[data-testid="counter-button"]',
        '.fit-input__inner',
        '[data-testid="agree-checkbox"]',
        '.fit-table',
        '.fit-table__sort-trigger',
      ],
      screenshotDir: SCREENSHOT_DIR,
    })
    const { page } = session
    try {
      // 1) Button 点击事件
      expect((await page.textContent('[data-testid="counter-button"]'))?.trim()).toBe('点击 0')
      await page.click('[data-testid="counter-button"]')
      await waitForText(page, '[data-testid="counter-button"]', '点击 1')
      await page.click('[data-testid="counter-button"]')
      await waitForText(page, '[data-testid="counter-button"]', '点击 2')

      // 2) Input v-model 双向绑定
      await page.fill('.fit-input__inner', 'FitUI')
      await waitForText(page, '[data-testid="input-value"]', 'FitUI')

      // 3) Checkbox v-model 切换
      expect((await page.textContent('[data-testid="checkbox-value"]'))?.trim()).toBe('false')
      await page.click('[data-testid="agree-checkbox"]')
      await waitForText(page, '[data-testid="checkbox-value"]', 'true')
      await page.click('[data-testid="agree-checkbox"]')
      await waitForText(page, '[data-testid="checkbox-value"]', 'false')

      // 4) Dialog v-model:open 打开/关闭（Teleport 到 body）
      await page.click('[data-testid="open-dialog"]')
      await page.waitForSelector('.fit-dialog', { state: 'visible', timeout: 5_000 })
      expect((await page.textContent('.fit-dialog__title'))?.trim()).toBe('测试弹窗')
      expect((await page.textContent('.fit-dialog__body'))?.trim()).toBe('弹窗内容')
      const dialogStyles = await collectStyles(page, {
        panel: '.fit-dialog__panel',
        mask: '.fit-dialog__mask',
      })
      expect(dialogStyles.panel?.display).toBe('block')
      expect(dialogStyles.panel?.borderStyle).toBe('solid')
      expect(dialogStyles.panel?.position).toBe('relative')
      expect(dialogStyles.mask?.position).toBe('fixed')
      await page.screenshot({
        path: resolve(SCREENSHOT_DIR, 'ui-dialog-open.png'),
        fullPage: true,
      })
      await page.click('.fit-dialog__close')
      await page.waitForSelector('.fit-dialog', { state: 'hidden', timeout: 5_000 })

      // 5) Table 排序：ascending → descending → 取消（取消静默）
      const sortTrigger = 'button[aria-label="按名称排序"]'
      const ariaSort = () =>
        page.evaluate(
          (selector) =>
            document.querySelector(selector)?.closest('th')?.getAttribute('aria-sort') ?? null,
          sortTrigger,
        )
      await page.click(sortTrigger)
      await page.waitForFunction(
        (selector) =>
          document.querySelector(selector)?.closest('th')?.getAttribute('aria-sort') ===
          'ascending',
        sortTrigger,
        { timeout: 5_000 },
      )
      expect(await ariaSort()).toBe('ascending')
      await page.click(sortTrigger)
      await page.waitForFunction(
        (selector) =>
          document.querySelector(selector)?.closest('th')?.getAttribute('aria-sort') ===
          'descending',
        sortTrigger,
        { timeout: 5_000 },
      )
      expect(await ariaSort()).toBe('descending')
      await page.click(sortTrigger)
      await page.waitForFunction(
        (selector) =>
          document.querySelector(selector)?.closest('th')?.getAttribute('aria-sort') === 'none',
        sortTrigger,
        { timeout: 5_000 },
      )
      expect(await ariaSort()).toBe('none')
      await waitForText(page, '[data-testid="sort-log"]', 'name:ascending,name:descending')

      // 6) Table 选择与当前行
      await page.click('tbody .fit-table__row:first-child .fit-checkbox')
      await waitForText(page, '[data-testid="selection-log"]', '1')
      await page.click('tbody .fit-table__row:first-child .fit-checkbox')
      await waitForText(page, '[data-testid="selection-log"]', 'empty')
      await page.click('tbody .fit-table__row:first-child td:nth-child(2)')
      await page.waitForFunction(
        () => document.querySelector('tbody .fit-table__row')?.classList.contains('is-current'),
        undefined,
        { timeout: 5_000 },
      )

      // 7) 明暗主题计算样式与截图（移开鼠标避免 hover 态干扰）
      await page.mouse.move(0, 0)
      const selectors = {
        button: '[data-testid="counter-button"]',
        input: '.fit-input',
        inputWrapper: '.fit-input__wrapper',
        checkboxBox: '.fit-checkbox__box',
        table: '.fit-table',
      }
      await setTheme(page, 'light')
      const light = await collectStyles(page, selectors)
      expect(light.button?.height).toBe('36px')
      expect(light.button?.backgroundColor).toBe('rgb(255, 255, 255)')
      expect(light.button?.color).toBe('rgb(24, 35, 34)')
      expect(light.input?.height).toBe('36px')
      expect(light.inputWrapper?.borderStyle).toBe('solid')
      expect(light.inputWrapper?.backgroundColor).toBe('rgb(255, 255, 255)')
      expect(light.checkboxBox?.width).toBe('16px')
      expect(light.checkboxBox?.height).toBe('16px')
      expect(light.table?.backgroundColor).toBe('rgb(255, 255, 255)')
      const lightShot = await page.screenshot({
        path: resolve(SCREENSHOT_DIR, 'ui-interactions-light.png'),
        fullPage: true,
      })
      expect(lightShot.byteLength).toBeGreaterThan(0)

      await setTheme(page, 'dark')
      const dark = await collectStyles(page, selectors)
      expect(dark.button?.backgroundColor).toBe('rgb(25, 30, 33)')
      expect(dark.button?.color).toBe('rgb(232, 239, 238)')
      expect(dark.inputWrapper?.backgroundColor).toBe('rgb(25, 30, 33)')
      expect(dark.checkboxBox?.borderColor).toBe('rgb(101, 125, 123)')
      expect(dark.table?.backgroundColor).toBe('rgb(25, 30, 33)')
      expect(dark.button?.backgroundColor).not.toBe(light.button?.backgroundColor)
      expect(dark.inputWrapper?.backgroundColor).not.toBe(light.inputWrapper?.backgroundColor)
      expect(dark.table?.backgroundColor).not.toBe(light.table?.backgroundColor)
      const darkShot = await page.screenshot({
        path: resolve(SCREENSHOT_DIR, 'ui-interactions-dark.png'),
        fullPage: true,
      })
      expect(darkShot.byteLength).toBeGreaterThan(0)
      expect(lightShot.equals(darkShot)).toBe(false)

      expect(session.errors, `页面错误：${session.errors.join('\n')}`).toEqual([])
    } finally {
      await closePage(session)
    }
  }, 480_000)

  it('AI Chat 子路径消费：发送消息/提示词选择/明暗主题与无页面错误', async () => {
    ensureInstalled()
    const out = buildScenario(aiApp)
    expect(out.css).toContain('.fit-ai-chat')
    expect(out.css).toContain('.fit-ai-bubble-list')
    expect(out.css).toContain('.fit-ai-bubble')
    expect(out.css).toContain('.fit-ai-markdown')
    expect(out.css).toContain('.fit-ai-sender')
    expect(out.css).toContain('.fit-ai-prompts')
    expect(out.css).not.toContain('.fit-table')
    expect(out.css).not.toContain('.fit-button')
    expect(countOccurrences(out.css, THEME_MARKER)).toBe(1)

    mkdirSync(SCREENSHOT_DIR, { recursive: true })
    const session = await openStaticPage({
      distDir: resolve(appDir, 'dist'),
      port: BROWSER_PORT,
      selectors: [
        '.fit-ai-chat',
        '.fit-ai-bubble',
        '.fit-ai-sender__inner',
        '.fit-ai-prompts__item',
      ],
      screenshotDir: SCREENSHOT_DIR,
    })
    const { page } = session
    try {
      await waitForCount(page, '.fit-ai-bubble', 1)
      await page.fill('.fit-ai-sender__inner', '你好 FitUI')
      await page.click('.fit-ai-sender__action--send')
      await waitForText(page, '[data-testid="submitted"]', '你好 FitUI')
      await waitForCount(page, '.fit-ai-bubble', 2)
      const textareaValue = await page.evaluate(
        () =>
          (document.querySelector('.fit-ai-sender__inner') as HTMLTextAreaElement | null)?.value,
      )
      expect(textareaValue).toBe('')
      const bubbles = await page.evaluate(() =>
        [...document.querySelectorAll('.fit-ai-bubble')].map((el) => (el.textContent ?? '').trim()),
      )
      expect(bubbles.some((text) => text.includes('你好 FitUI'))).toBe(true)

      await page.click('.fit-ai-prompts__item')
      await waitForText(page, '[data-testid="prompt-selected"]', '总结')
      await page.mouse.move(0, 0)

      const selectors = {
        chat: '.fit-ai-chat',
        bubble: '.fit-ai-bubble',
        markdown: '.fit-ai-bubble--assistant .fit-ai-markdown',
        senderBody: '.fit-ai-sender__body',
        promptsItem: '.fit-ai-prompts__item',
      }
      await setTheme(page, 'light')
      const light = await collectStyles(page, selectors)
      expect(light.chat?.display).toBe('flex')
      expect(light.chat?.flexDirection).toBe('column')
      expect(light.chat?.backgroundColor).toBe('rgb(248, 250, 250)')
      expect(light.bubble?.display).toBe('flex')
      expect(light.bubble?.color).toBe('rgb(24, 35, 34)')
      expect(light.markdown?.lineHeight).toBe('22px')
      expect(light.senderBody?.borderStyle).toBe('solid')
      expect(light.senderBody?.backgroundColor).toBe('rgb(255, 255, 255)')
      expect(light.promptsItem?.backgroundColor).toBe('rgb(255, 255, 255)')
      const lightShot = await page.screenshot({
        path: resolve(SCREENSHOT_DIR, 'ai-interactions-light.png'),
        fullPage: true,
      })
      expect(lightShot.byteLength).toBeGreaterThan(0)

      await setTheme(page, 'dark')
      const dark = await collectStyles(page, selectors)
      expect(dark.chat?.backgroundColor).toBe('rgb(16, 20, 22)')
      expect(dark.chat?.color).toBe('rgb(232, 239, 238)')
      expect(dark.bubble?.color).toBe('rgb(232, 239, 238)')
      expect(dark.markdown?.color).toBe('rgb(232, 239, 238)')
      expect(dark.senderBody?.backgroundColor).toBe('rgb(25, 30, 33)')
      expect(dark.promptsItem?.backgroundColor).toBe('rgb(25, 30, 33)')
      expect(dark.chat?.backgroundColor).not.toBe(light.chat?.backgroundColor)
      expect(dark.senderBody?.backgroundColor).not.toBe(light.senderBody?.backgroundColor)
      const darkShot = await page.screenshot({
        path: resolve(SCREENSHOT_DIR, 'ai-interactions-dark.png'),
        fullPage: true,
      })
      expect(darkShot.byteLength).toBeGreaterThan(0)
      expect(lightShot.equals(darkShot)).toBe(false)

      expect(session.errors, `页面错误：${session.errors.join('\n')}`).toEqual([])
    } finally {
      await closePage(session)
    }
  }, 480_000)
})
