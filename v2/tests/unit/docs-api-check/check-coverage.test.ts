import { describe, expect, it } from 'vitest'
import { checkCoverage, parseInventoryDirs } from '../../../apps/docs/scripts/check-coverage.mjs'

// D03 覆盖率检查单测：消费迁移清单目录 + 生成 docs-nav，缺失即失败，pending 显式豁免。

const inventoryMd = `# 迁移清单

| # | 旧目录 | 新目录 | 公开导出（旧→新） | 旧测试文件 | 用例数 | 任务 |
|---|---|---|---|---|---:|---|
| 1 | FButton | button | FButton→FitButton | button.test.ts | 14 | C01 |
| 2 | FInput | input | FInput→FitInput | input.test.ts | 27 | C05 |
| 33 | FSelect | select | FSelect→FitSelect | select.test.ts | 13 | C11 |
| 34 | FCodeBlock | code-block | FCodeBlock→FitCodeBlock | codeblock.test.ts | 4 | C11 |
| 新增 | — | config-provider | FitConfigProvider（新增） | — | — | P02 |

合计：34 目录。
`

const nav = {
  package: '@geniusmanyxh/fit-ui',
  kind: 'ui',
  categories: {
    basic: [
      {
        name: 'FitButton',
        dir: 'button',
        docs: 'components/button',
        description: '',
        examples: [],
        status: 'stable',
      },
      {
        name: 'FitConfigProvider',
        dir: 'config-provider',
        docs: 'components/config-provider',
        description: '',
        examples: [],
        status: 'stable',
      },
    ],
    form: [
      {
        name: 'FitInput',
        dir: 'input',
        docs: 'components/input',
        description: '',
        examples: [],
        status: 'stable',
      },
    ],
  },
}

describe('parseInventoryDirs', () => {
  it('提取编号行与「新增」行的新目录列', () => {
    expect(parseInventoryDirs(inventoryMd)).toEqual([
      'button',
      'input',
      'select',
      'code-block',
      'config-provider',
    ])
  })
})

describe('checkCoverage', () => {
  const dirs = ['button', 'input', 'select', 'code-block', 'config-provider']

  it('md 存在且进生成 nav → covered', () => {
    const result = checkCoverage(
      dirs,
      nav,
      ['button', 'input', 'config-provider'],
      ['select', 'code-block'],
    )
    expect(result.covered.sort()).toEqual(['button', 'config-provider', 'input'])
    expect(result.pending.sort()).toEqual(['code-block', 'select'])
    expect(result.missing).toEqual([])
  })

  it('非 pending 目录缺 md 或缺 nav → missing', () => {
    const result = checkCoverage(dirs, nav, ['button', 'input'], ['select', 'code-block'])
    expect(result.missing).toEqual(['config-provider'])
  })

  it('有 md 但不在 nav（未进侧边栏）→ missing', () => {
    const result = checkCoverage(
      dirs,
      nav,
      ['button', 'input', 'config-provider', 'select'],
      ['code-block'],
    )
    expect(result.missing).toEqual(['select'])
  })

  it('pending 目录合并后（md + nav 齐备）计入 covered', () => {
    const mergedNav = {
      ...nav,
      categories: {
        ...nav.categories,
        form: [
          ...nav.categories.form,
          {
            name: 'FitSelect',
            dir: 'select',
            docs: 'components/select',
            description: '',
            examples: [],
            status: 'stable',
          },
        ],
      },
    }
    const result = checkCoverage(
      dirs,
      mergedNav,
      ['button', 'input', 'config-provider', 'select'],
      ['select', 'code-block'],
    )
    expect(result.covered).toContain('select')
    expect(result.pending).toEqual(['code-block'])
    expect(result.missing).toEqual([])
  })
})
