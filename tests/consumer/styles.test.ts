// U05 真实发布包样式产物验收：55 组组件（UI 41 + AI 14）按需样式、依赖顺序、
// 公共主题、全量/按需入口与 tarball 清单完整性；与 style-consumption / style-browser 互补。
import { existsSync, readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { readPackedManifest } from '../package/consumer'
import { isInside } from '../package/consumer-fixture'
import { readUtf8, v2Root } from '../package/helpers'
import { appDir, ensureInstalled, ensurePacked } from '../treeshake/real-consumer'

const THEME_MARKER = '--fit-teal-600:'
const PRIVATE_IMPORT = /(?:from\s+|import\s*\(?\s*)['"]@fit-internal\//
const PRIVATE_CSS_IMPORT = /@import\s+['"]@fit-internal\//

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

function walk(dir: string, exts: string[]): string[] {
  const files: string[] = []
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) files.push(...walk(full, exts))
    else if (exts.some((ext) => entry.endsWith(ext))) files.push(full)
  }
  return files
}

describe('真实发布包样式产物（tarball 独立消费）', () => {
  it('消费项目脱离仓库、仅安装 tarball 包且版本与打包清单一致', () => {
    ensureInstalled()
    expect(isInside(v2Root, appDir)).toBe(false)
    expect(existsSync(resolve(appDir, 'node_modules/@fit-internal'))).toBe(false)
    const { uiTgz, aiTgz } = ensurePacked()
    for (const [pkgName, tgz] of [
      ['fit-ui', uiTgz],
      ['fit-ai', aiTgz],
    ] as const) {
      const manifest = readPackedManifest(tgz)
      const installed = JSON.parse(
        readUtf8(resolve(appDir, 'node_modules/@geniusmanyxh', pkgName, 'package.json')),
      ) as { version: string }
      expect(installed.version).toBe(manifest.version)
    }
  })

  it('55 组组件（UI 41 + AI 14）样式产物齐全且与依赖图一致', () => {
    ensureInstalled()
    for (const kind of ['ui', 'ai'] as const) {
      const manifest = loadManifest(kind)
      const graph = loadGraph(kind)
      const dist = installedDist(kind)
      expect(manifest.components.length, `${kind} 组件组数量`).toBe(kind === 'ui' ? 41 : 14)
      expect(graph.components.map((node) => node.dir).sort()).toEqual(
        manifest.components.map((component) => component.dir).sort(),
      )
      for (const component of manifest.components) {
        const node = graph.components.find((item) => item.dir === component.dir)
        expect(node, `${kind}/${component.dir} 缺少依赖图节点`).toBeTruthy()
        expect(node?.styles[node.styles.length - 1], `${kind}/${component.dir} 自身样式最后`).toBe(
          component.dir,
        )
        expect(new Set(node?.styles).size, `${kind}/${component.dir} 去重`).toBe(
          node?.styles.length,
        )
        const styleFile = resolve(dist, component.dir, 'style.css')
        expect(existsSync(styleFile), styleFile).toBe(true)
        const css = readUtf8(styleFile)
        expect(css.length, `${kind}/${component.dir} style.css 非空`).toBeGreaterThan(0)
        expect(css, `${kind}/${component.dir} 含组件选择器`).toContain('.fit-')
        expect(css, `${kind}/${component.dir} style.css 不内联主题`).not.toContain(THEME_MARKER)
        const js = readUtf8(resolve(dist, component.dir, 'index.js'))
        const cssImports = js
          .split('\n')
          .filter((line) => /^import ['"][^'"]+\.css['"]$/.test(line))
        const expected = [
          "import '../theme.css'",
          ...(node?.styles ?? []).map((styleDir) =>
            styleDir === component.dir
              ? "import './style.css'"
              : `import '../${styleDir}/style.css'`,
          ),
        ]
        expect(cssImports, `${kind}/${component.dir} CSS 导入顺序`).toEqual(expected)
      }
    }
  })

  it('主题令牌与 /theme、/style、/full、根入口纯 JS 契约（Core + AI）', () => {
    ensureInstalled()
    for (const kind of ['ui', 'ai'] as const) {
      const dist = installedDist(kind)
      const themeCss = readUtf8(resolve(dist, 'theme.css'))
      expect(themeCss, `${kind} 主题令牌`).toContain(THEME_MARKER)
      expect(themeCss, `${kind} 暗色主题选择器`).toContain("[data-fit-theme='dark']")
      expect(themeCss, `${kind} 主题不含组件样式`).not.toContain('.fit-button')
      const styleCss = readUtf8(resolve(dist, 'style.css'))
      expect(styleCss, `${kind} 全量样式`).toContain('.fit-')
      expect(readUtf8(resolve(dist, 'index.js')), `${kind} 根入口纯 JS`).not.toMatch(
        /import ['"][^'"]+\.css['"]/,
      )
      expect(readUtf8(resolve(dist, 'full.js')).startsWith("import './style.css'")).toBe(true)
      expect(readUtf8(resolve(dist, 'style.js'))).toContain("import './style.css'")
      expect(readUtf8(resolve(dist, 'theme.js'))).toContain("import './theme.css'")
    }
    const uiStyle = readUtf8(resolve(installedDist('ui'), 'style.css'))
    for (const marker of [
      '.fit-button',
      '.fit-table',
      '.fit-dialog',
      '.fit-input',
      '.fit-select',
    ]) {
      expect(uiStyle, `UI 全量样式含 ${marker}`).toContain(marker)
    }
    const aiStyle = readUtf8(resolve(installedDist('ai'), 'style.css'))
    for (const marker of [
      '.fit-ai-chat',
      '.fit-ai-bubble',
      '.fit-ai-markdown',
      '.fit-ai-sender',
      '.fit-ai-prompts',
      '.fit-ai-actions',
      '.fit-ai-sources',
      '.fit-ai-attachments',
      '.fit-ai-conversations',
      '.fit-ai-welcome',
      '.fit-ai-suggestion',
      '.fit-ai-thinking',
      '.fit-ai-tool-call',
    ]) {
      expect(aiStyle, `AI 全量样式含 ${marker}`).toContain(marker)
    }
  })

  it('tarball 清单导出全部组件子路径与 style.css，产物无私有模块引用', () => {
    ensureInstalled()
    const { uiTgz, aiTgz } = ensurePacked()
    for (const [kind, tgz] of [
      ['ui', uiTgz],
      ['ai', aiTgz],
    ] as const) {
      const manifest = readPackedManifest(tgz)
      const exports = manifest.exports as Record<string, unknown>
      expect(JSON.stringify(exports)).not.toContain('./src/')
      for (const component of loadManifest(kind).components) {
        expect(exports[`./${component.dir}`], `${kind}/${component.dir} 导出`).toBeTruthy()
        expect(
          exports[`./${component.dir}/style.css`],
          `${kind}/${component.dir}/style.css 导出`,
        ).toBeTruthy()
      }
      for (const subpath of ['./style', './theme', './full', './vite', './resolver']) {
        expect(exports[subpath], `${kind}${subpath} 导出`).toBeTruthy()
      }
      const dist = installedDist(kind)
      for (const file of walk(dist, ['.js'])) {
        expect(readUtf8(file), `${file} 不应引用私有模块`).not.toMatch(PRIVATE_IMPORT)
      }
      for (const file of walk(dist, ['.css'])) {
        expect(readUtf8(file), `${file} 不应 @import 私有模块`).not.toMatch(PRIVATE_CSS_IMPORT)
      }
    }
  })
})
