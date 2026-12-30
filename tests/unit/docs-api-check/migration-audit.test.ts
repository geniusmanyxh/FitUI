import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { v2Root } from '../../package/helpers'

// R04 RC.1 迁移核对数据一致性：43 个 1.x 公开导出映射与当前 index/包声明/冻结基线/manifest 对齐；
// 332 条旧测试映射到当前真实存在的 2.0 用例（文件 + 用例名），结论计数闭环。
// 数据来源：docs/superpowers/reports/RC-migration-audit.md（行号见报告；本测试不锁行号）。

const repoRoot = v2Root

interface ExportMapping {
  oldName: string
  newName: string
  dir: string
  subpath: string
  styleSubpath: string
  conclusion: '等价' | '改名' | '破坏替代' | '移除'
}

interface TestTarget {
  file: string
  name: string
}

interface TestMapping {
  seq: number
  section: number
  component: string
  oldFile: string
  oldIndex: number
  oldName: string
  conclusion: '等价' | '改名' | '破坏替代'
  targets: TestTarget[]
}

interface AuditData {
  exports: ExportMapping[]
  tests: TestMapping[]
}

const data = JSON.parse(
  readFileSync(resolve(repoRoot, 'tests/unit/docs-api-check/migration-audit-data.json'), 'utf8'),
) as AuditData

const manifest = JSON.parse(
  readFileSync(resolve(repoRoot, 'packages/ui/src/generated/manifest.json'), 'utf8'),
) as {
  components: { name: string; dir: string; exports: string[] }[]
}

const pkg = JSON.parse(readFileSync(resolve(repoRoot, 'packages/ui/package.json'), 'utf8')) as {
  exports: Record<string, unknown>
}

const freeze = JSON.parse(
  readFileSync(resolve(repoRoot, 'docs/superpowers/api/public-api-freeze.json'), 'utf8'),
) as {
  packages: Record<
    string,
    {
      values: string[]
      components: Record<string, { subpath: string }>
    }
  >
}

const uiFreeze = freeze.packages['@geniusmanyxh/fit-ui']
if (!uiFreeze) throw new Error('冻结基线缺少 @geniusmanyxh/fit-ui')

function parseIndexExports(): Map<string, number> {
  const source = readFileSync(resolve(repoRoot, 'packages/ui/src/index.ts'), 'utf8')
  const result = new Map<string, number>()
  source.split(/\r?\n/).forEach((line, index) => {
    const match = line.match(/^export \{([^}]+)\}/)
    if (!match) return
    for (const part of match[1]!.split(',')) {
      const name = part.trim()
      if (name) result.set(name, index + 1)
    }
  })
  return result
}

function parseTestNames(file: string): string[] {
  const source = readFileSync(resolve(repoRoot, file), 'utf8')
  const names: string[] = []
  const re = /^\s*(?:it|test)(?:\.\w+)?\(\s*(['"`])((?:\\.|(?!\1).)*)\1/
  for (const line of source.split(/\r?\n/)) {
    const match = line.match(re)
    if (!match) continue
    names.push(match[2]!.replace(/\\'/g, "'").replace(/\\"/g, '"'))
  }
  return names
}

const OLD_TEST_FILE_COUNTS: Record<string, number> = {
  'icon.test.ts': 3,
  'button.test.ts': 14,
  'divider.test.ts': 5,
  'tag.test.ts': 10,
  'badge.test.ts': 8,
  'avatar.test.ts': 11,
  'progress.test.ts': 13,
  'card.test.ts': 6,
  'empty.test.ts': 7,
  'skeleton.test.ts': 11,
  'result.test.ts': 10,
  'checkbox.test.ts': 9,
  'radio.test.ts': 7,
  'switch.test.ts': 9,
  'form.test.ts': 18,
  'form-item.test.ts': 5,
  'input.test.ts': 27,
  'inputnumber.test.ts': 14,
  'textarea.test.ts': 16,
  'modal.test.ts': 3,
  'drawer.test.ts': 12,
  'loading.test.ts': 4,
  'tooltip.test.ts': 5,
  'popover.test.ts': 9,
  'dropdown.test.ts': 3,
  'alert.test.ts': 5,
  'message.test.ts': 8,
  'notification.test.ts': 6,
  'table.test.ts': 21,
  'pagination.test.ts': 16,
  'menu.test.ts': 7,
  'tabs.test.ts': 8,
  'breadcrumb.test.ts': 5,
  'select.test.ts': 13,
  'codeblock.test.ts': 4,
}

const NO_TARGET_KEYS = new Set(['icon.test.ts#3', 'button.test.ts#5', 'button.test.ts#13'])

function countBy<T extends string>(items: T[]): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const item of items) counts[item] = (counts[item] ?? 0) + 1
  return counts
}

describe('R04 迁移核对：43 个旧公开导出映射', () => {
  it('43/43 导出覆盖 34 目录，结论分类计数为 破坏替代 39 / 等价 4 / 改名 0 / 移除 0', () => {
    expect(data.exports).toHaveLength(43)
    expect(new Set(data.exports.map((item) => item.oldName)).size).toBe(43)
    expect(new Set(data.exports.map((item) => item.newName)).size).toBe(43)
    expect(new Set(data.exports.map((item) => item.dir)).size).toBe(34)
    expect(countBy(data.exports.map((item) => item.conclusion))).toEqual({
      破坏替代: 39,
      等价: 4,
    })
  })

  it('映射规则与两个特例正确：FModal→FitDialog、FToolTip→FitTooltip，其余 F*→Fit*', () => {
    const special = new Map([
      ['FModal', 'FitDialog'],
      ['FToolTip', 'FitTooltip'],
    ])
    for (const item of data.exports) {
      const expected = special.get(item.oldName) ?? item.oldName.replace(/^F/, 'Fit')
      expect(item.newName, item.oldName).toBe(expected)
      expect(item.subpath).toBe(`./${item.dir}`)
      expect(item.styleSubpath).toBe(`./${item.dir}/style.css`)
    }
  })

  it('与 packages/ui/src/index.ts 当前导出无矛盾：43 个新导出均在、旧名均不在', () => {
    const indexExports = parseIndexExports()
    for (const item of data.exports) {
      expect(indexExports.has(item.newName), `${item.newName} 应导出于 index.ts`).toBe(true)
      expect(indexExports.has(item.oldName), `${item.oldName} 不应再导出于 index.ts`).toBe(false)
    }
    const mapped = new Set(data.exports.map((item) => item.newName))
    expect(mapped.size).toBe(43)
  })

  it('与 R02 冻结基线、R03 manifest/包声明子路径一致', () => {
    const manifestByName = new Map<string, { dir: string; exports: string[] }>()
    for (const component of manifest.components) {
      for (const name of component.exports) manifestByName.set(name, component)
    }
    for (const item of data.exports) {
      expect(uiFreeze.values, `${item.newName} 应在冻结 values`).toContain(item.newName)
      expect(uiFreeze.values, `${item.oldName} 不应在冻结 values`).not.toContain(item.oldName)
      const frozen = uiFreeze.components[item.newName]
      expect(frozen, `${item.newName} 应在冻结 components`).toBeDefined()
      expect(frozen?.subpath).toBe(item.subpath)
      const manifestComponent = manifestByName.get(item.newName)
      expect(manifestComponent, `${item.newName} 应在 manifest exports`).toBeDefined()
      expect(manifestComponent?.dir).toBe(item.dir)
      expect(pkg.exports[item.subpath], `${item.subpath} 应在 package.json exports`).toBeDefined()
      expect(
        pkg.exports[item.styleSubpath],
        `${item.styleSubpath} 应在 package.json exports`,
      ).toBeDefined()
    }
    expect(manifest.components).toHaveLength(41)
    expect(Object.keys(pkg.exports)).toHaveLength(89)
    expect(uiFreeze.values).toHaveLength(80)
  })
})

describe('R04 迁移核对：332 条旧测试对应关系', () => {
  it('332 条闭环：35 个旧测试文件计数与迁移清单一致，结论计数 等价 241 / 改名 50 / 破坏替代 41', () => {
    expect(data.tests).toHaveLength(332)
    expect(data.tests.map((item) => item.seq)).toEqual(
      Array.from({ length: 332 }, (_, index) => index + 1),
    )
    const byOldFile: Record<string, number> = {}
    for (const item of data.tests) {
      byOldFile[item.oldFile] = (byOldFile[item.oldFile] ?? 0) + 1
    }
    expect(byOldFile).toEqual(OLD_TEST_FILE_COUNTS)
    expect(countBy(data.tests.map((item) => item.conclusion))).toEqual({
      等价: 241,
      改名: 50,
      破坏替代: 41,
    })
  })

  it('每条旧测试的唯一键不重复，且仅 3 条纯移除行无替代定位', () => {
    const keys = data.tests.map((item) => `${item.oldFile}#${item.oldIndex}`)
    expect(new Set(keys).size).toBe(332)
    const withoutTargets = data.tests.filter((item) => item.targets.length === 0)
    expect(new Set(withoutTargets.map((item) => `${item.oldFile}#${item.oldIndex}`))).toEqual(
      NO_TARGET_KEYS,
    )
    expect(withoutTargets.every((item) => item.conclusion === '破坏替代')).toBe(true)
  })

  it('329 条有替代定位的旧测试均指向当前真实存在的测试文件与用例名', () => {
    const nameCache = new Map<string, Set<string>>()
    for (const item of data.tests) {
      for (const target of item.targets) {
        expect(
          target.file.startsWith('packages/ui/src/') || target.file.startsWith('tests/e2e/'),
          `${item.oldName} 目标路径 ${target.file}`,
        ).toBe(true)
        let names = nameCache.get(target.file)
        if (!names) {
          names = new Set(parseTestNames(target.file))
          nameCache.set(target.file, names)
        }
        expect(
          names.has(target.name),
          `${item.oldFile}#${item.oldIndex} 缺用例 ${target.file}「${target.name}」`,
        ).toBe(true)
      }
    }
  })
})
