// U03 公开示例消费验收：真实 tarball 安装到独立消费项目，对全部公开示例
// （自动发现，不写死数量）执行逐示例生产构建 + 严格类型检查（strict + skipLibCheck:false）。
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ensurePacked } from '../treeshake/real-consumer'
import {
  discoverExampleIds,
  ensureExamplesConsumer,
  readPublicExamples,
  runExamplesBuild,
  runExamplesTypecheck,
} from './examples-consumer'

function collectByExt(dir: string, ext: string): string {
  let text = ''
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) text += collectByExt(full, ext)
    else if (entry.endsWith(ext)) text += readFileSync(full, 'utf-8')
  }
  return text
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
    const css = collectByExt(resolve(consumer.dir, 'dist'), '.css')
    expect(css).toContain('.fit-button')
    expect(css).toContain('.fit-table')
    expect(css).toContain('.fit-ai-chat')
  }, 600_000)

  it('全部公开示例通过严格类型检查（strict + skipLibCheck:false）', () => {
    const consumer = ensureExamplesConsumer()
    const result = runExamplesTypecheck(consumer.dir)
    expect(result.output).not.toContain('TS2307')
    expect(result.status, result.output).toBe(0)
  }, 600_000)
})
