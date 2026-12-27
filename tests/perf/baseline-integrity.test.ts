// 基线完整性守卫：既有 8 场景 baseline.json 保持 8 场景 + threshold 0.1 且与专项基线
// 场景集合互不重叠；运行器源码不得写入任何基线文件（禁止自动覆盖）。
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { SPECIAL_SCENARIOS } from '../../apps/benchmark/scenarios-list.mjs'
import { v2Root } from '../package/helpers'

const EXISTING_SCENARIOS = [
  'button-mount',
  'button-update',
  'input-update',
  'table-render',
  'table-sort',
  'bubble-list',
  'streaming',
  'dialog-cycle',
]

function stripLineComments(source: string): string {
  return source.replace(/\/\/.*$/gm, '')
}

describe('性能基线完整性（禁止自动覆盖）', () => {
  it('既有 8 场景 baseline.json 保持 8 场景与 threshold 0.1', () => {
    const baseline = JSON.parse(
      readFileSync(resolve(v2Root, 'tests/perf/baseline.json'), 'utf-8'),
    ) as { threshold: number; scenarios: Record<string, { medianMs: number }> }
    expect(Object.keys(baseline.scenarios).sort()).toEqual([...EXISTING_SCENARIOS].sort())
    expect(baseline.threshold).toBe(0.1)
  })

  it('专项基线场景集合与既有 8 场景互不重叠', () => {
    const baseline = JSON.parse(
      readFileSync(resolve(v2Root, 'tests/perf/scenarios-baseline.json'), 'utf-8'),
    ) as { scenarios: Record<string, unknown> }
    const specialIds = Object.keys(baseline.scenarios)
    expect(specialIds.sort()).toEqual(SPECIAL_SCENARIOS.map((scenario) => scenario.id).sort())
    expect(specialIds.filter((id) => EXISTING_SCENARIOS.includes(id))).toEqual([])
  })

  it('基准运行器不写入 tests/perf 基线文件', () => {
    const sources = [
      'apps/benchmark/run.mjs',
      'apps/benchmark/run-scenarios.mjs',
      'apps/benchmark/run-table.mjs',
      'apps/benchmark/runner-lib.mjs',
    ].map((file) => ({
      file,
      source: stripLineComments(readFileSync(resolve(v2Root, file), 'utf-8')),
    }))
    for (const { file, source } of sources) {
      expect(source, `${file} 不应引用既有基线文件`).not.toContain('tests/perf/baseline.json')
      expect(source, `${file} 不应引用专项基线文件`).not.toContain('scenarios-baseline.json')
      expect(source, `${file} 不应写入 baseline 文件`).not.toMatch(/writeFileSync\([^)]*baseline/i)
    }
  })
})
