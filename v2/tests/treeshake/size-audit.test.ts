// 构建体积审计（计划 13.7 交付 6）：minify 开启（vite.size.config.ts）真实消费侧构建，
// 首屏入口 JS/CSS 原始与 gzip 字节；逐组件体积读消费侧 node_modules dist（tarball 口径）。
// 口径：首屏 = index.html 直接引用的 js/css；gzip = 逐文件 gzipSync 后求和；
// 逐组件 = dist/<dir>/index.js + style.css 入口文件（不含共享 chunk 与公共主题，报告披露）。
// 结果落盘 apps/benchmark/results/size-audit.json（results/ 不提交，报告附数据）。
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { readUtf8, v2Root } from '../package/helpers'
import { appDir, buildScenario, ensureInstalled } from './real-consumer'

interface Size {
  raw: number
  gzip: number
}

interface ScenarioSize {
  entryJs: Size
  entryCss: Size
  asyncJs: Size
  asyncCss: Size
}

const SIZE_CONFIG = 'vite.size.config.ts'
const plainApp = '<template>\n  <div>plain</div>\n</template>\n'

const buttonApp = [
  '<script setup lang="ts" vapor>',
  "import { FitButton } from '@geniusmanyxh/fit-ui/button'",
  '</script>',
  '',
  '<template>',
  '  <FitButton>size</FitButton>',
  '</template>',
  '',
].join('\n')

const buttonInputApp = [
  '<script setup lang="ts" vapor>',
  "import { FitButton } from '@geniusmanyxh/fit-ui/button'",
  "import { FitInput } from '@geniusmanyxh/fit-ui/input'",
  '</script>',
  '',
  '<template>',
  '  <FitButton>size</FitButton>',
  '  <FitInput placeholder="size" />',
  '</template>',
  '',
].join('\n')

const bubbleApp = [
  '<script setup lang="ts" vapor>',
  "import { FitAiBubble } from '@geniusmanyxh/fit-ai/bubble'",
  '</script>',
  '',
  '<template>',
  '  <FitAiBubble',
  `    :message="{ id: 'm1', role: 'assistant', content: '你好', status: 'completed' }"`,
  '  />',
  '</template>',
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

const aiFullMain = [
  "import { createVaporApp } from 'vue'",
  "import full from '@geniusmanyxh/fit-ai/full'",
  "import App from './app.vue'",
  '',
  'const app = createVaporApp(App)',
  'app.use(full)',
  "app.mount('#app')",
  '',
].join('\n')

function measure(files: string[]): Size {
  let raw = 0
  let gzip = 0
  for (const file of files) {
    const buf = readFileSync(file)
    raw += buf.byteLength
    if (buf.byteLength > 0) gzip += gzipSync(buf).byteLength
  }
  return { raw, gzip }
}

function walk(dir: string, ext: string): string[] {
  const found: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) found.push(...walk(full, ext))
    else if (entry.name.endsWith(ext)) found.push(full)
  }
  return found
}

/** minify 开启构建后按 index.html 引用切分首屏/异步产物并测字节。 */
function measureScenario(app: string, main?: string): ScenarioSize {
  buildScenario(app, main ? { config: SIZE_CONFIG, main } : { config: SIZE_CONFIG })
  const dist = resolve(appDir, 'dist')
  const html = readUtf8(resolve(dist, 'index.html'))
  const refs = [...html.matchAll(/(?:src|href)="\/([^"]+)"/g)].map((m) => resolve(dist, m[1] ?? ''))
  const entrySet = new Set(refs)
  const js = walk(dist, '.js')
  const css = walk(dist, '.css')
  return {
    entryJs: measure(js.filter((f) => entrySet.has(f))),
    entryCss: measure(css.filter((f) => entrySet.has(f))),
    asyncJs: measure(js.filter((f) => !entrySet.has(f))),
    asyncCss: measure(css.filter((f) => !entrySet.has(f))),
  }
}

const scenarios: Record<string, ScenarioSize> = {}
const components: Record<string, Record<string, { js: Size; css: Size }>> = {}

describe('构建体积审计（minify 开启，tarball 消费侧）', () => {
  it('场景 plain：未使用组件库的 vue 应用底噪', () => {
    ensureInstalled()
    scenarios.plain = measureScenario(plainApp)
    expect(scenarios.plain.entryJs.raw).toBeGreaterThan(0)
    expect(scenarios.plain.entryCss.raw).toBe(0)
  }, 480_000)

  it('场景 button-only：仅 FitButton 子路径', () => {
    ensureInstalled()
    scenarios['button-only'] = measureScenario(buttonApp)
    expect(scenarios['button-only'].entryJs.raw).toBeGreaterThan(0)
    expect(scenarios['button-only'].entryCss.raw).toBeGreaterThan(0)
  }, 480_000)

  it('场景 button+input：Button+Input 子路径', () => {
    ensureInstalled()
    scenarios['button-input'] = measureScenario(buttonInputApp)
    expect(scenarios['button-input'].entryJs.raw).toBeGreaterThan(0)
  }, 480_000)

  it('场景 ui-full：Core 全量入口 app.use', () => {
    ensureInstalled()
    scenarios['ui-full'] = measureScenario(plainApp, uiFullMain)
    expect(scenarios['ui-full'].entryJs.raw).toBeGreaterThan(0)
    expect(scenarios['ui-full'].entryCss.raw).toBeGreaterThan(0)
  }, 480_000)

  it('场景 ai-bubble：仅 FitAiBubble（markdown-it 同步、shiki 异步）', () => {
    ensureInstalled()
    scenarios['ai-bubble'] = measureScenario(bubbleApp)
    expect(scenarios['ai-bubble'].entryJs.raw).toBeGreaterThan(0)
    // shiki 仅异步 chunk，不进首屏
    expect(scenarios['ai-bubble'].asyncJs.raw).toBeGreaterThan(0)
  }, 480_000)

  it('场景 ai-full：AI 全量入口 app.use', () => {
    ensureInstalled()
    scenarios['ai-full'] = measureScenario(plainApp, aiFullMain)
    expect(scenarios['ai-full'].entryJs.raw).toBeGreaterThan(0)
  }, 480_000)

  it('逐组件 dist 体积盘点（ui/ai 全部组件入口 JS+CSS，tarball 口径）', () => {
    ensureInstalled()
    for (const kind of ['ui', 'ai'] as const) {
      const pkg = kind === 'ui' ? 'fit-ui' : 'fit-ai'
      const manifest = JSON.parse(
        readUtf8(resolve(v2Root, `packages/${kind}/src/generated/manifest.json`)),
      ) as { components: Array<{ name: string; dir: string }> }
      const distRoot = resolve(appDir, `node_modules/@geniusmanyxh/${pkg}/dist`)
      components[kind] = {}
      for (const c of manifest.components) {
        const jsFile = join(distRoot, c.dir, 'index.js')
        const cssFile = join(distRoot, c.dir, 'style.css')
        expect(existsSync(jsFile), jsFile).toBe(true)
        expect(existsSync(cssFile), cssFile).toBe(true)
        components[kind][c.dir] = { js: measure([jsFile]), css: measure([cssFile]) }
      }
    }
  }, 480_000)

  it('体积排序断言 + 结果落盘 size-audit.json', () => {
    // 按需 < 全量；未使用 < 单组件 < 全量；AI 单组件 < AI 全量
    expect(scenarios.plain.entryJs.raw).toBeLessThan(scenarios['button-only'].entryJs.raw)
    expect(scenarios['button-only'].entryJs.raw).toBeLessThan(scenarios['ui-full'].entryJs.raw)
    expect(scenarios['button-only'].entryJs.raw).toBeLessThan(scenarios['button-input'].entryJs.raw)
    expect(scenarios['ai-bubble'].entryJs.raw).toBeLessThan(scenarios['ai-full'].entryJs.raw)
    // gzip 必须小于原始体积（所有非空产物）
    for (const [name, s] of Object.entries(scenarios)) {
      for (const part of ['entryJs', 'entryCss', 'asyncJs', 'asyncCss'] as const) {
        if (s[part].raw > 0) {
          expect(s[part].gzip, `${name}.${part}`).toBeLessThan(s[part].raw)
        }
      }
    }
    const outDir = resolve(v2Root, 'apps/benchmark/results')
    mkdirSync(outDir, { recursive: true })
    writeFileSync(
      resolve(outDir, 'size-audit.json'),
      `${JSON.stringify(
        {
          generatedAt: new Date().toISOString(),
          criteria:
            '首屏=index.html 直接引用 js/css；gzip=逐文件 gzipSync 求和；逐组件=tarball dist 入口文件（不含共享 chunk 与公共主题）；minify 开启',
          scenarios,
          components,
        },
        null,
        2,
      )}\n`,
      'utf-8',
    )
  }, 480_000)
})
