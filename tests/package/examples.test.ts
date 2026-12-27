// U03 公开示例消费验收：真实 tarball 安装到独立消费项目，对全部公开示例
// （自动发现，不写死数量）执行逐示例生产构建 + 严格类型检查（strict + skipLibCheck:false）。
import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from 'node:fs'
import { isAbsolute, join, relative, resolve } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ensurePacked } from '../treeshake/real-consumer'
import { isInside } from './consumer-fixture'
import {
  discoverExampleIds,
  ensureExamplesConsumer,
  readPublicExamples,
  runExamplesBuild,
  runExamplesTypecheck,
} from './examples-consumer'
import { v2Root } from './helpers'

function collectByExt(dir: string, ext: string): string {
  let text = ''
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) text += collectByExt(full, ext)
    else if (entry.endsWith(ext)) text += readFileSync(full, 'utf-8')
  }
  return text
}

function listByExt(dir: string, ext: string): string[] {
  const files: string[] = []
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) files.push(...listByExt(full, ext))
    else if (entry.endsWith(ext)) files.push(full)
  }
  return files
}

beforeAll(() => {
  // 构建真实包并重新生成 examples.json，保证消费测试与 DemoFrame 使用同一份最新转换结果。
  ensurePacked()
})

describe('公开示例消费（真实 tarball，独立项目生产构建 + 严格类型检查）', () => {
  it('生成产物覆盖全部示例文件（自动发现，不写死数量）且无内部引用', () => {
    const examples = readPublicExamples()
    const discovered = discoverExampleIds()
    expect(discovered.length).toBeGreaterThan(0)
    // Alpha.2 基线 105 个示例；新增示例自动纳入测试，不设上限
    expect(discovered.length).toBeGreaterThanOrEqual(105)
    console.log(`[U05] 公开示例数量：${discovered.length}`)
    expect(Object.keys(examples).sort()).toEqual(discovered)

    for (const [id, source] of Object.entries(examples)) {
      expect(source, id).not.toMatch(/@fit-internal\//)
      expect(source, id).not.toMatch(/from\s+['"]\.{1,2}\//)
      expect(source, id).not.toMatch(/icons\/src|packages\//)
      expect(source, id).toMatch(/<script\b[^>]*\bvapor\b/)
      // 值导入一律走组件子路径；根入口仅允许类型导入
      const rootValueImports = [
        ...source.matchAll(
          /^import\s+(?!type\b)[^\n]*from\s+['"]@geniusmanyxh\/fit-(?:ui|ai)['"]/gm,
        ),
      ]
      expect(rootValueImports, id).toEqual([])
    }

    const inputFeatures = examples['core/input/features'] ?? ''
    expect(inputFeatures).toContain('const searchIcon: FitIconData')
    expect(inputFeatures).toContain('const userIcon: FitIconData')
    expect(inputFeatures).toContain("import type { FitIconData } from '@geniusmanyxh/fit-ui'")
    expect(inputFeatures).toContain("import { FitInput } from '@geniusmanyxh/fit-ui/input'")

    const menuCollapse = examples['core/menu/collapse'] ?? ''
    expect(menuCollapse).toContain('const menuArrowIcon: FitIconData')
    expect(menuCollapse).toContain("import type { FitIconData } from '@geniusmanyxh/fit-ui'")
    expect(menuCollapse).toContain(
      "import { FitMenu, FitMenuItem, FitSubMenu } from '@geniusmanyxh/fit-ui/menu'",
    )

    expect(examples['core/avatar/basic']).toContain(
      "import type { FitSize } from '@geniusmanyxh/fit-ui'",
    )
    expect(examples['core/tag/basic']).toContain(
      "import type { FitColor } from '@geniusmanyxh/fit-ui'",
    )
    expect(examples['core/tag/variants']).toContain(
      "import type { FitSize, FitVariant } from '@geniusmanyxh/fit-ui'",
    )
    expect(examples['ai/chat/basic']).toContain(
      "import type { FitAiMessage } from '@geniusmanyxh/fit-ai'",
    )
    expect(examples['ai/chat/basic']).toContain(
      "import { FitAiChat } from '@geniusmanyxh/fit-ai/chat'",
    )
  }, 60_000)

  it('独立消费项目脱离仓库：不继承根 tsconfig/路径别名/隐式依赖，仅安装 tarball 包', () => {
    const consumer = ensureExamplesConsumer()
    expect(isInside(v2Root, consumer.dir)).toBe(false)
    const tsconfig = JSON.parse(readFileSync(resolve(consumer.dir, 'tsconfig.json'), 'utf-8')) as {
      extends?: string
      compilerOptions?: Record<string, unknown>
    }
    expect(tsconfig.extends).toBeUndefined()
    expect(tsconfig.compilerOptions?.strict).toBe(true)
    expect(tsconfig.compilerOptions?.skipLibCheck).toBe(false)
    expect(tsconfig.compilerOptions?.noUncheckedIndexedAccess).toBe(true)
    expect(tsconfig.compilerOptions?.paths).toBeUndefined()
    const pkg = JSON.parse(readFileSync(resolve(consumer.dir, 'package.json'), 'utf-8')) as {
      dependencies?: Record<string, string>
      devDependencies?: Record<string, string>
    }
    const versions = [
      ...Object.values(pkg.dependencies ?? {}),
      ...Object.values(pkg.devDependencies ?? {}),
    ]
    for (const version of versions) {
      expect(version).not.toMatch(/^(workspace|link|portal):/)
      expect(version).not.toMatch(/^[\^~]|latest/)
    }
    expect(existsSync(resolve(consumer.dir, 'node_modules/@fit-internal'))).toBe(false)
    for (const pkgName of ['fit-ui', 'fit-ai']) {
      const installed = resolve(consumer.dir, 'node_modules/@geniusmanyxh', pkgName)
      expect(existsSync(installed), `${pkgName} 已安装`).toBe(true)
      const real = realpathSync(installed)
      const rel = relative(consumer.dir, real)
      expect(
        rel.startsWith('..') || isAbsolute(rel),
        `${pkgName} 必须来自消费项目自身 node_modules：${real}`,
      ).toBe(false)
    }
  }, 60_000)

  it('全部公开示例在独立消费项目生产构建通过（逐示例入口）', () => {
    const consumer = ensureExamplesConsumer()
    const result = runExamplesBuild(consumer.dir)
    expect(result.status, result.output).toBe(0)
    const ids = Object.keys(consumer.examples).sort()
    expect(ids.length).toBeGreaterThan(0)
    for (const id of ids) {
      const entry = resolve(consumer.dir, 'dist', 'entries', `${id}.js`)
      expect(existsSync(entry), `缺少示例入口产物 ${id}`).toBe(true)
      expect(readFileSync(entry).length, `示例入口产物为空 ${id}`).toBeGreaterThan(0)
    }
    const entriesRoot = resolve(consumer.dir, 'dist', 'entries')
    const entryFiles = listByExt(entriesRoot, '.js')
      .map((file) => relative(entriesRoot, file).replaceAll('\\', '/'))
      .sort()
    expect(entryFiles).toEqual(ids.map((id) => `${id}.js`).sort())
    const dist = resolve(consumer.dir, 'dist')
    const css = collectByExt(dist, '.css')
    expect(css).toContain('.fit-button')
    expect(css).toContain('.fit-table')
    expect(css).toContain('.fit-ai-chat')
    const js = collectByExt(dist, '.js')
    expect(js).not.toMatch(/(?:from\s+|import\s*\(?\s*)['"]@fit-internal\//)
    expect(css).not.toMatch(/@import\s+['"]@fit-internal\//)
    expect(js).not.toContain('packages/ui/src')
    expect(js).not.toContain('packages/ai/src')
  }, 600_000)

  it('全部公开示例通过严格类型检查（strict + skipLibCheck:false）', () => {
    const consumer = ensureExamplesConsumer()
    const result = runExamplesTypecheck(consumer.dir)
    expect(result.output).not.toContain('TS2307')
    expect(result.output).not.toMatch(/error TS\d+/)
    expect(result.status, result.output).toBe(0)
  }, 600_000)
})
