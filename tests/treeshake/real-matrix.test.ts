// 计划 13.8 真实包按需矩阵（行 1/2/3/4/5/8/9/10 + C11 补充场景）：
// 独立消费项目安装 @geniusmanyxh/fit-ui 与 fit-ai tarball，逐场景真实 vite build。
// 行 6/7（仅 Core 无 AI / AI Bubble 不引全量）由 ai-isolation.test.ts 场景 A/B 覆盖。
// 断言口径与 matrix.test.ts 一致：JS/CSS 全文按类名/主题标记检索；首屏 = index.html 直接引用的 js/css。
// 偏差记录：真实包无 ./icons 子路径（@fit-internal/icons 为 private），行 8 用内联单图标数据验证。
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { describe, expect, it } from 'vitest'
import { countOccurrences } from '../package/helpers'
import { appDir, buildScenario, ensureInstalled, typecheckConsumer } from './real-consumer'

// 公共主题唯一标记（primitive.css 全文仅出现 1 次）
const THEME_MARKER = '--fit-teal-600:'

const plainApp = '<template>\n  <div>plain</div>\n</template>\n'

const asyncTableMain = [
  "import { createVaporApp } from 'vue'",
  "import App from './app.vue'",
  '',
  "createVaporApp(App).mount('#app')",
  "window.addEventListener('load', () => {",
  "  void import('@geniusmanyxh/fit-ui/table')",
  '})',
  '',
].join('\n')

const uiFullMain = [
  "import { createVaporApp } from 'vue'",
  "import full from '@geniusmanyxh/fit-ui/full'",
  "import App from './app.vue'",
  '',
  'const app = createVaporApp(App)',
  'app.use(full)',
  "app.mount('#app')",
  '',
].join('\n')

describe('真实包 tree-shaking 矩阵（tarball 消费侧构建，计划 13.8）', () => {
  it('行 1：自动导入仅 FitButton，其余组件零残留，主题仅 1 次', () => {
    ensureInstalled()
    const out = buildScenario(
      [
        '<script setup lang="ts" vapor>',
        '// 不手动 import：由 @geniusmanyxh/fit-ui/vite 包级插件注入',
        '</script>',
        '',
        '<template>',
        '  <FitButton>auto</FitButton>',
        '</template>',
        '',
      ].join('\n'),
      { config: 'vite.auto.config.ts' },
    )
    expect(out.js).toContain('fit-button')
    for (const cls of ['fit-table', 'fit-select', 'fit-dialog', 'fit-ai-']) {
      expect(out.js).not.toContain(cls)
    }
    expect(out.css).toContain('.fit-button')
    for (const cls of ['.fit-table', '.fit-select', '.fit-dialog']) {
      expect(out.css).not.toContain(cls)
    }
    expect(countOccurrences(out.css, THEME_MARKER)).toBe(1)
  }, 480_000)

  it('行 2：Button+Input 子路径按需，公共主题去重仅 1 次', () => {
    ensureInstalled()
    const out = buildScenario(
      [
        '<script setup lang="ts" vapor>',
        "import { FitButton } from '@geniusmanyxh/fit-ui/button'",
        "import { FitInput } from '@geniusmanyxh/fit-ui/input'",
        '</script>',
        '',
        '<template>',
        '  <FitButton>ok</FitButton>',
        '  <FitInput placeholder="name" />',
        '</template>',
        '',
      ].join('\n'),
    )
    expect(out.js).toContain('fit-button')
    expect(out.js).toContain('fit-input')
    expect(out.js).not.toContain('fit-table')
    expect(out.css).toContain('.fit-button')
    expect(out.css).toContain('.fit-input')
    expect(out.css).not.toContain('.fit-table')
    expect(countOccurrences(out.css, THEME_MARKER)).toBe(1)
  }, 480_000)

  it('行 3：未使用组件库时零残留（无 JS/CSS/主题泄漏）', () => {
    ensureInstalled()
    const out = buildScenario(plainApp)
    for (const cls of ['fit-button', 'fit-input', 'fit-table', 'fit-ai-']) {
      expect(out.js).not.toContain(cls)
    }
    expect(out.css).not.toContain('--fit-')
    expect(out.css).not.toContain('.fit-')
  }, 480_000)

  it('行 4：Resolver 返回路径可静态导入，JS+CSS 自动关联，类型检查通过', async () => {
    ensureInstalled()
    const resolverUrl = pathToFileURL(
      resolve(appDir, 'node_modules/@geniusmanyxh/fit-ui/dist/resolver.js'),
    ).href
    const { FitUIResolver } = (await import(resolverUrl)) as {
      FitUIResolver: () => (name: string) => { name: string; from: string } | undefined
    }
    const resolved = FitUIResolver()('FitButton')
    expect(resolved).toEqual({ name: 'FitButton', from: '@geniusmanyxh/fit-ui/button' })
    expect(FitUIResolver()('FitAiBubble')).toBeUndefined()
    const out = buildScenario(
      [
        '<script setup lang="ts" vapor>',
        `import { FitButton, type FitButtonProps } from '${resolved?.from}'`,
        '',
        "const props: FitButtonProps = { size: 'md', disabled: false }",
        '</script>',
        '',
        '<template>',
        '  <FitButton v-bind="props">resolver</FitButton>',
        '</template>',
        '',
      ].join('\n'),
    )
    expect(out.js).toContain('fit-button')
    expect(out.css).toContain('.fit-button')
    expect(countOccurrences(out.css, THEME_MARKER)).toBe(1)
    const check = typecheckConsumer()
    expect(check.status, check.output).toBe(0)
  }, 480_000)

  it('行 5：异步 import Table 独立 chunk，首屏 JS/CSS 不含 Table', () => {
    ensureInstalled()
    const out = buildScenario(plainApp, { main: asyncTableMain })
    expect(out.entryJs).not.toContain('fit-table')
    expect(out.entryCss).not.toContain('.fit-table')
    expect(out.asyncJs).toContain('fit-table')
    expect(out.asyncCss).toContain('.fit-table')
  }, 480_000)

  it('行 8：单图标 check 在、close 零残留（内联数据，真实包无 ./icons 子路径）', () => {
    ensureInstalled()
    const out = buildScenario(
      [
        '<script setup lang="ts" vapor>',
        "import { FitIcon, registerIcons, type FitIconData } from '@geniusmanyxh/fit-ui/icon'",
        '',
        "const checkIcon: FitIconData = { viewBox: '0 0 24 24', body: '<path d=\"M5 12l5 5 9-11\"/>' }",
        'registerIcons({ check: checkIcon })',
        '</script>',
        '',
        '<template>',
        '  <FitIcon name="check" label="确认" />',
        '</template>',
        '',
      ].join('\n'),
    )
    expect(out.js).toContain('M5 12l5 5 9-11')
    expect(out.js).not.toContain('M6 6l12 12M18 6L6 18')
    expect(out.js).toContain('fit-icon')
    expect(out.js).not.toContain('fit-button')
    expect(out.js).not.toContain('fit-table')
    expect(out.css).toContain('.fit-icon')
  }, 480_000)

  it('行 9：full 全量注册入口包含全部组件与样式，主题仍仅 1 次', () => {
    ensureInstalled()
    const out = buildScenario(plainApp, { main: uiFullMain })
    for (const cls of [
      'fit-button',
      'fit-input',
      'fit-table',
      'fit-select',
      'fit-dialog',
      'fit-icon',
      'fit-code-block',
      'fit-alert',
    ]) {
      expect(out.js).toContain(cls)
    }
    expect(out.js).toContain('app.component')
    for (const cls of ['.fit-button', '.fit-table', '.fit-select', '.fit-dialog']) {
      expect(out.css).toContain(cls)
    }
    expect(countOccurrences(out.css, THEME_MARKER)).toBe(1)
  }, 480_000)

  it('行 10：多组件类型化应用 tarball 独立构建 + vue-tsc 类型检查通过', () => {
    ensureInstalled()
    const out = buildScenario(
      [
        '<script setup lang="ts" vapor>',
        "import { ref } from 'vue'",
        "import { FitButton } from '@geniusmanyxh/fit-ui/button'",
        "import { FitInput } from '@geniusmanyxh/fit-ui/input'",
        "import { FitSelect, type FitSelectOption } from '@geniusmanyxh/fit-ui/select'",
        "import { FitTable, type FitTableColumn, type FitTableRow } from '@geniusmanyxh/fit-ui/table'",
        '',
        'const columns: FitTableColumn[] = [',
        "  { key: 'name', label: '名称' },",
        "  { key: 'score', label: '分数', sortable: true },",
        ']',
        'const rows: FitTableRow[] = [',
        "  { name: 'a', score: 1 },",
        "  { name: 'b', score: 2 },",
        ']',
        "const options: FitSelectOption[] = [{ value: 'a', label: 'A' }]",
        "const text = ref('')",
        '</script>',
        '',
        '<template>',
        '  <FitButton>ok</FitButton>',
        '  <FitInput v-model="text" />',
        '  <FitSelect :options="options" />',
        '  <FitTable :columns="columns" :data="rows" />',
        '</template>',
        '',
      ].join('\n'),
    )
    for (const cls of ['fit-button', 'fit-input', 'fit-select', 'fit-table']) {
      expect(out.js).toContain(cls)
    }
    const check = typecheckConsumer()
    expect(check.status, check.output).toBe(0)
  }, 480_000)

  it('C11a：FitSelect 子路径按需，Button/Table/CodeBlock 零残留', () => {
    ensureInstalled()
    const out = buildScenario(
      [
        '<script setup lang="ts" vapor>',
        "import { FitSelect } from '@geniusmanyxh/fit-ui/select'",
        '</script>',
        '',
        '<template>',
        `  <FitSelect :options="[{ value: 'a', label: 'A' }]" />`,
        '</template>',
        '',
      ].join('\n'),
    )
    expect(out.js).toContain('fit-select')
    for (const cls of ['fit-button', 'fit-table', 'fit-code-block']) {
      expect(out.js).not.toContain(cls)
    }
    expect(out.css).toContain('.fit-select')
    for (const cls of ['.fit-button', '.fit-table', '.fit-code-block']) {
      expect(out.css).not.toContain(cls)
    }
  }, 480_000)

  it('C11b：FitCodeBlock 自研 tokenizer 异步分离，首屏不含 highlight，零 shiki', () => {
    ensureInstalled()
    const out = buildScenario(
      [
        '<script setup lang="ts" vapor>',
        "import { FitCodeBlock } from '@geniusmanyxh/fit-ui/code-block'",
        '</script>',
        '',
        '<template>',
        '  <FitCodeBlock code="const a = 1" language="js" />',
        '</template>',
        '',
      ].join('\n'),
    )
    // 高亮 tokenizer（tokenizeJs）仅异步 chunk：首屏 JS 不含，异步 JS 含
    expect(out.entryJs).toContain('fit-code-block')
    expect(out.entryJs).not.toContain('tokenizeJs')
    expect(out.asyncJs).toContain('tokenizeJs')
    // Core 高亮为自研 tokenizer，全程零 shiki（codeToHast 为 shiki 标记）
    expect(out.js).not.toContain('codeToHast')
    expect(out.js).not.toContain('fit-ai-')
    expect(out.css).toContain('.fit-code-block')
  }, 480_000)
})
