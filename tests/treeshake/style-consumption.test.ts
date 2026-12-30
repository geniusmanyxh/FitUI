import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { countOccurrences, readUtf8, v2Root } from '../package/helpers'
import { appDir, buildScenario, ensureInstalled } from './real-consumer'

const THEME_MARKER = '--fit-teal-600:'
const SHIKI_MARKERS = ['codeToHast', 'createHighlighter']
const MARKDOWN_IT_MARKERS = ['normalizeLink', 'parseLinkDestination']

interface ManifestComponent {
  name: string
  dir: string
  exports: string[]
}

interface Manifest {
  package: string
  kind: 'ui' | 'ai'
  components: ManifestComponent[]
}

interface StyleNode {
  dir: string
  name: string
  direct: string[]
  styles: string[]
}

interface StyleGraph {
  package: string
  kind: 'ui' | 'ai'
  components: StyleNode[]
}

function loadManifest(kind: 'ui' | 'ai'): Manifest {
  return JSON.parse(
    readUtf8(resolve(v2Root, `packages/${kind}/src/generated/manifest.json`)),
  ) as Manifest
}

function installedDist(kind: 'ui' | 'ai'): string {
  const pkg = kind === 'ui' ? 'fit-ui' : 'fit-ai'
  return resolve(appDir, `node_modules/@geniusmanyxh/${pkg}/dist`)
}

function loadGraph(kind: 'ui' | 'ai'): StyleGraph {
  return JSON.parse(readUtf8(resolve(installedDist(kind), 'style-deps.json'))) as StyleGraph
}

function extractSelectors(css: string): string[] {
  const selectors: string[] = []
  for (const line of css.split('\n')) {
    const trimmed = line.trim()
    if (!trimmed.endsWith('{')) continue
    const raw = trimmed.slice(0, -1).trim()
    if (!raw.startsWith('.') || raw.includes(',')) continue
    selectors.push(raw)
  }
  return selectors
}

function uniqueMarkers(kind: 'ui' | 'ai'): Map<string, string> {
  const manifest = loadManifest(kind)
  const dist = installedDist(kind)
  const selectorsByDir = new Map<string, Set<string>>()
  for (const component of manifest.components) {
    const css = readUtf8(resolve(dist, component.dir, 'style.css'))
    selectorsByDir.set(component.dir, new Set(extractSelectors(css)))
  }
  const markers = new Map<string, string>()
  for (const component of manifest.components) {
    const own = selectorsByDir.get(component.dir) ?? new Set<string>()
    const others = new Set<string>()
    for (const [dir, selectors] of selectorsByDir) {
      if (dir === component.dir) continue
      for (const selector of selectors) others.add(selector)
    }
    const selector = [...own].find((candidate) => !others.has(candidate))
    if (!selector) throw new Error(`组件 ${component.dir} 缺少唯一 CSS 选择器标记`)
    markers.set(component.dir, `${selector} {`)
  }
  return markers
}

function componentApp(kind: 'ui' | 'ai', component: ManifestComponent): string {
  const pkg = kind === 'ui' ? '@geniusmanyxh/fit-ui' : '@geniusmanyxh/fit-ai'
  return [
    '<script setup lang="ts" vapor>',
    `import { ${component.name} } from '${pkg}/${component.dir}'`,
    '</script>',
    '',
    '<template>',
    `  <${component.name} />`,
    '</template>',
    '',
  ].join('\n')
}

describe('按需样式消费：tarball 子路径入口', () => {
  it('53 个组件组子路径 JS 入口按依赖图导入 CSS（依赖在前、自身在后、去重、主题仅一次）', () => {
    ensureInstalled()
    const uiGraph = loadGraph('ui')
    const aiGraph = loadGraph('ai')
    expect(uiGraph.components).toHaveLength(41)
    expect(aiGraph.components).toHaveLength(12)
    for (const [kind, graph] of [
      ['ui', uiGraph],
      ['ai', aiGraph],
    ] as const) {
      const dist = installedDist(kind)
      for (const node of graph.components) {
        const js = readUtf8(resolve(dist, node.dir, 'index.js'))
        const cssImports = js
          .split('\n')
          .filter((line) => /^import ['"][^'"]+\.css['"]$/.test(line))
        const expected = [
          "import '../theme.css'",
          ...node.styles.map((styleDir) =>
            styleDir === node.dir ? "import './style.css'" : `import '../${styleDir}/style.css'`,
          ),
        ]
        expect(cssImports, `${kind}/${node.dir}`).toEqual(expected)
        expect(node.styles[node.styles.length - 1], `${kind}/${node.dir} 自身样式最后`).toBe(
          node.dir,
        )
        expect(new Set(node.styles).size, `${kind}/${node.dir} 去重`).toBe(node.styles.length)
        const ownCss = readUtf8(resolve(dist, node.dir, 'style.css'))
        expect(ownCss, `${kind}/${node.dir} style.css 不内联主题`).not.toContain(THEME_MARKER)
      }
    }
  })

  it('53 个组件组真实 Vite 构建：仅加载自身与依赖样式，主题仅 1 次，无全量样式预引入', () => {
    ensureInstalled()
    const manifests = new Map<'ui' | 'ai', Manifest>()
    const graphs = new Map<'ui' | 'ai', StyleGraph>()
    const markersByKind = new Map<'ui' | 'ai', Map<string, string>>()
    for (const kind of ['ui', 'ai'] as const) {
      manifests.set(kind, loadManifest(kind))
      graphs.set(kind, loadGraph(kind))
      markersByKind.set(kind, uniqueMarkers(kind))
    }
    for (const kind of ['ui', 'ai'] as const) {
      const manifest = manifests.get(kind)!
      const graph = graphs.get(kind)!
      const markers = markersByKind.get(kind)!
      const nodeByDir = new Map(graph.components.map((node) => [node.dir, node]))
      for (const component of manifest.components) {
        const node = nodeByDir.get(component.dir)
        expect(node, `${kind}/${component.dir} 缺少依赖图节点`).toBeTruthy()
        const out = buildScenario(componentApp(kind, component))
        const ownMarker = markers.get(component.dir)!
        expect(out.css, `${kind}/${component.dir} 缺少自身样式 ${ownMarker}`).toContain(ownMarker)
        expect(countOccurrences(out.css, THEME_MARKER), `${kind}/${component.dir} 主题次数`).toBe(1)
        const styleDirs = node!.styles
        let previousIndex = -1
        for (const styleDir of styleDirs) {
          const marker = markers.get(styleDir)!
          const index = out.css.indexOf(marker)
          expect(
            index,
            `${kind}/${component.dir} 缺少依赖样式 ${styleDir} (${marker})`,
          ).toBeGreaterThanOrEqual(0)
          expect(index, `${kind}/${component.dir} 样式顺序 ${styleDir}`).toBeGreaterThan(
            previousIndex,
          )
          previousIndex = index
        }
        for (const [otherDir, marker] of markers) {
          if (styleDirs.includes(otherDir)) continue
          expect(out.css, `${kind}/${component.dir} 不应加载 ${otherDir} 样式`).not.toContain(
            marker,
          )
        }
      }
    }
  }, 600_000)

  it('Vapor 自动导入插件：FitTable 与 FitAiChat 自动加载依赖样式，主题仅 1 次', () => {
    ensureInstalled()
    const table = buildScenario(
      [
        '<script setup lang="ts" vapor>',
        '// 不手动 import：由 @geniusmanyxh/fit-ui/vite 包级插件注入',
        '</script>',
        '',
        '<template>',
        '  <FitTable />',
        '</template>',
        '',
      ].join('\n'),
      { config: 'vite.auto.config.ts' },
    )
    expect(table.js).toContain('fit-table')
    for (const marker of ['.fit-checkbox', '.fit-empty', '.fit-loading', '.fit-table']) {
      expect(table.css, `FitTable 自动导入应包含 ${marker}`).toContain(marker)
    }
    expect(table.css).not.toContain('.fit-dialog')
    expect(countOccurrences(table.css, THEME_MARKER)).toBe(1)

    const chat = buildScenario(
      [
        '<script setup lang="ts" vapor>',
        '// 不手动 import：由 @geniusmanyxh/fit-ai/vite 包级插件注入',
        '</script>',
        '',
        '<template>',
        '  <FitAiChat />',
        '</template>',
        '',
      ].join('\n'),
      { config: 'vite.auto-ai.config.ts' },
    )
    expect(chat.js).toContain('fit-ai-chat')
    for (const marker of [
      '.fit-ai-bubble-list',
      '.fit-ai-bubble',
      '.fit-ai-sender',
      '.fit-ai-prompts',
      '.fit-ai-markdown',
      '.fit-ai-chat',
    ]) {
      expect(chat.css, `FitAiChat 自动导入应包含 ${marker}`).toContain(marker)
    }
    expect(chat.css).not.toContain('.fit-table')
    expect(countOccurrences(chat.css, THEME_MARKER)).toBe(1)
  }, 480_000)

  it('单独导入 Button：不引入 Table/Dialog/AI/Shiki，主题仅 1 次', () => {
    ensureInstalled()
    const out = buildScenario(
      [
        '<script setup lang="ts" vapor>',
        "import { FitButton } from '@geniusmanyxh/fit-ui/button'",
        '</script>',
        '',
        '<template>',
        '  <FitButton>only-button</FitButton>',
        '</template>',
        '',
      ].join('\n'),
    )
    expect(out.js).toContain('fit-button')
    for (const marker of [
      'fit-table',
      'fit-dialog',
      'fit-ai-',
      ...MARKDOWN_IT_MARKERS,
      ...SHIKI_MARKERS,
    ]) {
      expect(out.js, `JS 不应包含 ${marker}`).not.toContain(marker)
    }
    expect(out.css).toContain('.fit-button')
    for (const marker of ['.fit-table', '.fit-dialog', '.fit-ai-', '.fit-checkbox']) {
      expect(out.css, `CSS 不应包含 ${marker}`).not.toContain(marker)
    }
    expect(countOccurrences(out.css, THEME_MARKER)).toBe(1)
  }, 480_000)

  it('异步导入 Table：首屏不含 Table 及依赖样式，异步 chunk 含 Checkbox/Empty/Loading/Table 样式', () => {
    ensureInstalled()
    const out = buildScenario('<template>\n  <div>plain</div>\n</template>\n', {
      main: [
        "import { createVaporApp } from 'vue'",
        "import App from './app.vue'",
        '',
        "createVaporApp(App).mount('#app')",
        "window.addEventListener('load', () => {",
        "  void import('@geniusmanyxh/fit-ui/table')",
        '})',
        '',
      ].join('\n'),
    })
    for (const marker of ['fit-table', 'fit-checkbox', 'fit-empty', 'fit-loading']) {
      expect(out.entryJs, `首屏 JS 不应包含 ${marker}`).not.toContain(marker)
    }
    for (const marker of ['.fit-table', '.fit-checkbox', '.fit-empty', '.fit-loading']) {
      expect(out.entryCss, `首屏 CSS 不应包含 ${marker}`).not.toContain(marker)
    }
    expect(out.entryCss).not.toContain(THEME_MARKER)
    expect(out.asyncJs).toContain('fit-table')
    for (const marker of ['.fit-checkbox', '.fit-empty', '.fit-loading', '.fit-table']) {
      expect(out.asyncCss, `异步 CSS 应包含 ${marker}`).toContain(marker)
    }
    expect(countOccurrences(out.asyncCss, THEME_MARKER)).toBe(1)
    const order = ['.fit-checkbox', '.fit-empty', '.fit-loading', '.fit-table'].map((marker) =>
      out.asyncCss.indexOf(marker),
    )
    expect(order).toEqual([...order].sort((a, b) => a - b))
  }, 480_000)

  it('根入口 + /style 全量样式；/theme 仅公共主题令牌；根入口保持纯 JS', () => {
    ensureInstalled()
    const rootStyle = buildScenario(
      [
        '<script setup lang="ts" vapor>',
        "import { FitButton } from '@geniusmanyxh/fit-ui'",
        "import '@geniusmanyxh/fit-ui/style'",
        '</script>',
        '',
        '<template>',
        '  <FitButton>root-style</FitButton>',
        '</template>',
        '',
      ].join('\n'),
    )
    expect(rootStyle.js).toContain('fit-button')
    expect(rootStyle.js).not.toContain('fit-table')
    for (const marker of ['.fit-button', '.fit-table', '.fit-dialog']) {
      expect(rootStyle.css, `全量样式应包含 ${marker}`).toContain(marker)
    }
    expect(countOccurrences(rootStyle.css, THEME_MARKER)).toBe(1)

    const themeOnly = buildScenario('<template>\n  <div>theme-only</div>\n</template>\n', {
      main: [
        "import { createVaporApp } from 'vue'",
        "import '@geniusmanyxh/fit-ui/theme'",
        "import App from './app.vue'",
        '',
        "createVaporApp(App).mount('#app')",
        '',
      ].join('\n'),
    })
    expect(countOccurrences(themeOnly.css, THEME_MARKER)).toBe(1)
    expect(themeOnly.css).not.toContain('.fit-button')
    expect(themeOnly.css).not.toContain('.fit-table')
    expect(themeOnly.js).not.toContain('fit-button')

    const dist = installedDist('ui')
    expect(readUtf8(resolve(dist, 'index.js'))).not.toMatch(/import ['"][^'"]+\.css['"]/)
    expect(readUtf8(resolve(dist, 'full.js')).startsWith("import './style.css'")).toBe(true)
    expect(readUtf8(resolve(dist, 'style.js'))).toContain("import './style.css'")
    expect(readUtf8(resolve(dist, 'theme.js'))).toContain("import './theme.css'")
  }, 480_000)
})
