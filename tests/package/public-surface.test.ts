// E02 优先补测 7：真实发布包声明、样式及示例消费补充验收。
// 与 U05/U03 互补：从真实 tarball 清单与构建产物核对声明入口、样式令牌与示例覆盖。
import { existsSync, readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ensurePacked } from '../treeshake/real-consumer'
import { readPackedManifest } from './consumer'
import { discoverExampleIds, readPublicExamples } from './examples-consumer'
import { readUtf8, v2Root } from './helpers'

interface PackedManifest {
  name: string
  version: string
  type: string
  files: string[]
  sideEffects: string[]
  exports: Record<string, unknown>
  publishConfig?: { access?: string; exports?: Record<string, unknown> }
  peerDependencies?: Record<string, string>
  peerDependenciesMeta?: Record<string, { optional?: boolean }>
  dependencies?: Record<string, string>
}

interface ManifestComponent {
  name: string
  dir: string
}

interface Manifest {
  components: ManifestComponent[]
}

let uiManifest: PackedManifest
let aiManifest: PackedManifest

beforeAll(() => {
  const { uiTgz, aiTgz } = ensurePacked()
  uiManifest = readPackedManifest(uiTgz) as unknown as PackedManifest
  aiManifest = readPackedManifest(aiTgz) as unknown as PackedManifest
})

function distDir(kind: 'ui' | 'ai'): string {
  return resolve(v2Root, 'packages', kind, 'dist')
}

function loadManifest(kind: 'ui' | 'ai'): Manifest {
  return JSON.parse(
    readUtf8(resolve(v2Root, `packages/${kind}/src/generated/manifest.json`)),
  ) as Manifest
}

function walk(dir: string, ext: string): string[] {
  const files: string[] = []
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) files.push(...walk(full, ext))
    else if (entry.endsWith(ext)) files.push(full)
  }
  return files
}

describe('真实发布包声明、样式与示例消费（补充）', () => {
  it('tarball 清单字段与 dist 入口一致：files/sideEffects/peerDependencies/publishConfig', () => {
    for (const [kind, manifest, pkgName] of [
      ['ui', uiManifest, '@geniusmanyxh/fit-ui'],
      ['ai', aiManifest, '@geniusmanyxh/fit-ai'],
    ] as const) {
      expect(manifest.name).toBe(pkgName)
      expect(manifest.type).toBe('module')
      expect(manifest.files).toEqual(['dist'])
      expect(manifest.publishConfig?.access).toBe('public')
      for (const marker of [
        '**/*.css',
        './dist/*/index.js',
        './dist/full.js',
        './dist/style.js',
        './dist/theme.js',
      ]) {
        expect(manifest.sideEffects, `${kind} sideEffects ${marker}`).toContain(marker)
      }
      expect(manifest.peerDependencies?.vue, `${kind} vue peer`).toBeTruthy()
      expect(JSON.stringify(manifest.exports)).not.toContain('./src/')

      const dist = distDir(kind)
      const exports = manifest.exports as Record<string, unknown>
      for (const [subpath, target] of Object.entries(exports)) {
        if (subpath === './package.json') continue
        if (typeof target === 'string') {
          expect(target, `${kind}${subpath} 样式导出`).toMatch(/^\.\/dist\/.*\.css$/)
          expect(
            existsSync(resolve(dist, target.slice('./dist/'.length))),
            `${kind}${subpath}`,
          ).toBe(true)
          continue
        }
        const conditions = target as { types?: string; import?: string }
        expect(conditions.types, `${kind}${subpath} types`).toMatch(/^\.\/dist\/.*\.d\.ts$/)
        expect(conditions.import, `${kind}${subpath} import`).toMatch(/^\.\/dist\/.*\.js$/)
        expect(
          existsSync(resolve(dist, conditions.types!.slice('./dist/'.length))),
          `${kind}${subpath} types 文件`,
        ).toBe(true)
        expect(
          existsSync(resolve(dist, conditions.import!.slice('./dist/'.length))),
          `${kind}${subpath} import 文件`,
        ).toBe(true)
      }
    }
    expect(aiManifest.peerDependencies?.['@geniusmanyxh/fit-ui']).toBeTruthy()
    expect(aiManifest.peerDependenciesMeta?.['@geniusmanyxh/fit-ui']?.optional).toBe(true)
    expect(uiManifest.peerDependencies?.['@geniusmanyxh/fit-ui']).toBeUndefined()
    expect(aiManifest.dependencies?.['markdown-it']).toBeTruthy()
    expect(aiManifest.dependencies?.shiki).toBeTruthy()
  })

  it('声明产物：vite/resolver/full/types 与组件声明齐全且无私有模块说明符', () => {
    for (const kind of ['ui', 'ai'] as const) {
      const dist = distDir(kind)
      for (const file of [
        'index.d.ts',
        'full.d.ts',
        'types.d.ts',
        'resolver/index.d.ts',
        'vite/index.d.ts',
      ]) {
        expect(existsSync(resolve(dist, file)), `${kind} dist/${file}`).toBe(true)
      }
      for (const component of loadManifest(kind).components) {
        expect(
          existsSync(resolve(dist, component.dir, 'index.d.ts')),
          `${kind}/${component.dir} 声明`,
        ).toBe(true)
      }
      const dtsFiles = walk(dist, '.d.ts')
      expect(dtsFiles.length).toBeGreaterThan(0)
      for (const file of dtsFiles) {
        expect(readUtf8(file), file).not.toMatch(/(?:from\s+|import\()\s*['"]@fit-internal\//)
      }
    }
    for (const kind of ['ui', 'ai'] as const) {
      const viteDts = readUtf8(resolve(distDir(kind), 'vite/index.d.ts'))
      expect(viteDts, `${kind} vite 声明`).toContain('createVaporAutoImport')
      expect(viteDts, `${kind} vite 默认导出`).toContain('fitVaporPlugin')
      const fullDts = readUtf8(resolve(distDir(kind), 'full.d.ts'))
      expect(fullDts, `${kind} full 声明`).toContain('install')
    }
    expect(readUtf8(resolve(distDir('ui'), 'resolver/index.d.ts'))).toContain('FitUIResolver')
    expect(readUtf8(resolve(distDir('ai'), 'resolver/index.d.ts'))).toContain('FitAiResolver')
  })

  it('样式产物：组件 CSS 仅使用设计令牌变量，无硬编码主题色与私有 @import', () => {
    for (const kind of ['ui', 'ai'] as const) {
      const dist = distDir(kind)
      for (const component of loadManifest(kind).components) {
        const css = readUtf8(resolve(dist, component.dir, 'style.css'))
        expect(css, `${kind}/${component.dir} 选择器`).toContain('.fit-')
        if (component.dir === 'config-provider') {
          expect(css, `${kind}/${component.dir} 仅承载主题属性`).toContain('display: contents')
        } else {
          expect(css, `${kind}/${component.dir} 使用设计令牌`).toContain('var(--fit-')
        }
        expect(css, `${kind}/${component.dir} 无硬编码十六进制色`).not.toMatch(
          /#[0-9a-fA-F]{3,8}\b/,
        )
        expect(css, `${kind}/${component.dir} 无私有 @import`).not.toMatch(
          /@import\s+['"]@fit-internal\//,
        )
      }
      const themeCss = readUtf8(resolve(dist, 'theme.css'))
      expect(themeCss, `${kind} 主题令牌`).toContain('--fit-teal-600:')
      expect(themeCss, `${kind} 暗色主题`).toContain("[data-fit-theme='dark']")
    }
  })

  it('示例消费：全部组件均有公开示例，示例仅经公开子路径导入且为 Vapor 组件', () => {
    const examples = readPublicExamples()
    const discovered = discoverExampleIds()
    expect(Object.keys(examples).sort()).toEqual(discovered)
    for (const kind of ['ui', 'ai'] as const) {
      const prefix = kind === 'ui' ? 'core' : 'ai'
      const pkgName = kind === 'ui' ? '@geniusmanyxh/fit-ui' : '@geniusmanyxh/fit-ai'
      for (const component of loadManifest(kind).components) {
        const matched = discovered.filter((id) => id.startsWith(`${prefix}/${component.dir}/`))
        expect(matched.length, `${kind}/${component.dir} 公开示例`).toBeGreaterThan(0)
        const subpathImport = new RegExp(
          `from\\s+['"]${pkgName.replace('/', '\\/')}/${component.dir}['"]`,
        )
        const usesSubpath = matched.some((id) => subpathImport.test(examples[id] ?? ''))
        expect(usesSubpath, `${kind}/${component.dir} 示例经子路径导入`).toBe(true)
      }
    }
    for (const [id, source] of Object.entries(examples)) {
      expect(source, id).toMatch(/<script\b[^>]*\bvapor\b/)
      expect(source, id).not.toMatch(/@fit-internal\//)
      expect(source, id).not.toMatch(/from\s+['"]\.{1,2}\//)
      expect(source, id).not.toMatch(/packages\//)
      const rootValueImports = [
        ...source.matchAll(
          /^import\s+(?!type\b)[^\n]*from\s+['"]@geniusmanyxh\/fit-(?:ui|ai)['"]/gm,
        ),
      ]
      expect(rootValueImports, id).toEqual([])
    }
  })
})
