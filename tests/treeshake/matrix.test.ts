// tree-shaking 场景矩阵：同一 tarball 消费项目，逐场景改写入口后真实 vite build（minify off）。
// 断言口径：JS/CSS 全文按类名/主题标记/SVG path 检索；首屏 = index.html 直接引用的 js/css。
import { readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { beforeAll, describe, expect, it } from 'vitest'
import { ensureConsumer, runInConsumer, type ConsumerContext } from '../package/consumer'
import { countOccurrences, fixtureRoot, readUtf8 } from '../package/helpers'

let ctx: ConsumerContext

const MAIN_BASE = [
  "import { createVaporApp } from 'vue'",
  "import App from './app.vue'",
  '',
  'createVaporApp(App).mount(',
]

interface BuildOutput {
  js: string
  css: string
  entryJs: string
  entryCss: string
  asyncJs: string
  asyncCss: string
}

function collect(dir: string, ext: string, filter?: (file: string) => boolean): string {
  let text = ''
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) text += collect(full, ext, filter)
    else if (entry.name.endsWith(ext) && (!filter || filter(full))) text += readUtf8(full)
  }
  return text
}

function buildScenario(main: string, app: string): BuildOutput {
  writeFileSync(resolve(ctx.dir, 'src/main.ts'), main, 'utf-8')
  writeFileSync(resolve(ctx.dir, 'src/app.vue'), app, 'utf-8')
  const result = runInConsumer(ctx.dir, ['node_modules/vite/bin/vite.js', 'build'])
  if (result.status !== 0) throw new Error(`场景构建失败:\n${result.output}`)
  const dist = resolve(ctx.dir, 'dist')
  const html = readUtf8(resolve(dist, 'index.html'))
  const refs = [...html.matchAll(/(?:src|href)="\/([^"]+)"/g)].map((m) => resolve(dist, m[1] ?? ''))
  const entrySet = new Set(refs)
  const js = collect(dist, '.js')
  const css = collect(dist, '.css')
  return {
    js,
    css,
    entryJs: collect(dist, '.js', (f) => entrySet.has(f)),
    entryCss: collect(dist, '.css', (f) => entrySet.has(f)),
    asyncJs: collect(dist, '.js', (f) => !entrySet.has(f)),
    asyncCss: collect(dist, '.css', (f) => !entrySet.has(f)),
  }
}

const plainApp = '<template>\n  <div>plain</div>\n</template>\n'
const plainMain = `${MAIN_BASE.join('\n')}'#app')\n`

beforeAll(() => {
  ctx = ensureConsumer()
})

describe('tree-shaking 场景矩阵（tarball 消费侧真实构建）', () => {
  it('场景 1：自动导入单组件 A，B/C 零残留，主题标记仅 1 次', () => {
    const out = buildScenario(
      plainMain,
      '<script setup lang="ts" vapor>\n// 不手动 import：由包级 Vapor 插件注入\n</script>\n\n<template>\n  <FitProbeA label="only-a" />\n</template>\n',
    )
    expect(out.js).toContain('fit-probe-a')
    expect(out.js).not.toContain('fit-probe-b')
    expect(out.js).not.toContain('fit-probe-c')
    expect(out.css).toContain('.fit-probe-a')
    expect(out.css).not.toContain('.fit-probe-b')
    expect(out.css).not.toContain('.fit-probe-c')
    expect(countOccurrences(out.css, '--fit-probe-theme-marker')).toBe(1)
  })

  it('场景 2：子路径按需 A+B，C 零残留，主题去重仅 1 次', () => {
    const out = buildScenario(
      plainMain,
      [
        '<script setup lang="ts" vapor>',
        "import { FitProbeA } from '@fit-fixtures/build-probe/probe-a'",
        "import { FitProbeB } from '@fit-fixtures/build-probe/probe-b'",
        '</script>',
        '',
        '<template>',
        '  <FitProbeA label="a" />',
        '  <FitProbeB />',
        '</template>',
        '',
      ].join('\n'),
    )
    expect(out.js).toContain('fit-probe-a')
    expect(out.js).toContain('fit-probe-b')
    expect(out.js).not.toContain('fit-probe-c')
    expect(out.css).toContain('.fit-probe-a')
    expect(out.css).toContain('.fit-probe-b')
    expect(out.css).not.toContain('.fit-probe-c')
    expect(countOccurrences(out.css, '--fit-probe-theme-marker')).toBe(1)
  })

  it('场景 3：未使用组件库时零残留（无 JS/CSS/主题泄漏）', () => {
    const out = buildScenario(plainMain, plainApp)
    expect(out.js).not.toContain('fit-probe-')
    expect(out.css).not.toContain('fit-probe-')
    expect(out.css).not.toContain('--fit-probe-theme-marker')
  })

  it('场景 4：异步 import probe-c 独立 chunk，首屏 JS/CSS 不含 C', () => {
    const out = buildScenario(
      [
        plainMain.trimEnd(),
        "window.addEventListener('load', () => {",
        "  void import('@fit-fixtures/build-probe/probe-c')",
        '})',
        '',
      ].join('\n'),
      plainApp,
    )
    expect(out.entryJs).not.toContain('fit-probe-c')
    expect(out.entryCss).not.toContain('.fit-probe-c')
    expect(out.asyncJs).toContain('fit-probe-c')
    expect(out.asyncJs).toContain('fit-probe-c__row')
    expect(out.asyncCss).toContain('.fit-probe-c')
    expect(out.asyncCss).toContain('.fit-probe-c__row')
  })

  it('场景 5：单图标 check 在、close 零残留', () => {
    const out = buildScenario(
      [
        "import { checkIcon } from '@fit-fixtures/build-probe/icons/check'",
        plainMain.trimEnd(),
        'console.log(checkIcon.viewBox)',
        '',
      ].join('\n'),
      plainApp,
    )
    expect(out.js).toContain('M5 12l5 5 9-11')
    expect(out.js).not.toContain('M6 6l12 12M18 6L6 18')
    expect(out.js).not.toContain('closeIcon')
  })

  it('场景 6：Resolver 返回路径可静态导入，JS 与 CSS 自动关联', async () => {
    const resolverUrl = pathToFileURL(resolve(fixtureRoot, 'dist/resolver.js')).href
    const { FitUIResolver } = (await import(resolverUrl)) as {
      FitUIResolver: () => (name: string) => { name: string; from: string } | undefined
    }
    const resolved = FitUIResolver()('FitProbeA')
    expect(resolved).toEqual({ name: 'FitProbeA', from: '@fit-fixtures/build-probe/probe-a' })
    const out = buildScenario(
      plainMain,
      [
        '<script setup lang="ts" vapor>',
        `import { FitProbeA } from '${resolved?.from}'`,
        '</script>',
        '',
        '<template>',
        '  <FitProbeA label="resolver" />',
        '</template>',
        '',
      ].join('\n'),
    )
    expect(out.js).toContain('fit-probe-a')
    expect(out.css).toContain('.fit-probe-a')
    expect(countOccurrences(out.css, '--fit-probe-theme-marker')).toBe(1)
    expect(out.js).not.toContain('fit-probe-b')
    expect(out.js).not.toContain('fit-probe-c')
  })

  it('场景 7：full 全量注册入口包含全部组件与样式，主题仍仅 1 次', () => {
    const out = buildScenario(
      [
        "import { createVaporApp } from 'vue'",
        "import full from '@fit-fixtures/build-probe/full'",
        "import App from './app.vue'",
        '',
        'const app = createVaporApp(App)',
        'app.use(full)',
        "app.mount('#app')",
        '',
      ].join('\n'),
      plainApp,
    )
    for (const marker of ['fit-probe-a', 'fit-probe-b', 'fit-probe-c', 'fit-probe-c__row']) {
      expect(out.js).toContain(marker)
    }
    expect(out.js).toContain('app.component')
    for (const cls of ['.fit-probe-a', '.fit-probe-b', '.fit-probe-c', '.fit-probe-c__row']) {
      expect(out.css).toContain(cls)
    }
    expect(countOccurrences(out.css, '--fit-probe-theme-marker')).toBe(1)
  })

  it('场景 8：根入口纯 JS 再导出可静态摇树（按需样式走子路径/自动导入）', () => {
    const out = buildScenario(
      plainMain,
      [
        '<script setup lang="ts" vapor>',
        "import { FitProbeA } from '@fit-fixtures/build-probe'",
        '</script>',
        '',
        '<template>',
        '  <FitProbeA label="root" />',
        '</template>',
        '',
      ].join('\n'),
    )
    expect(out.js).toContain('fit-probe-a')
    expect(out.js).not.toContain('fit-probe-b')
    expect(out.js).not.toContain('fit-probe-c')
  })
})
