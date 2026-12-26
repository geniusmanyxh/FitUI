// 性能回归守卫（计划 13.7）：同场景中位数退化 >10% 判 FAIL 阻止集成。
// 基线：tests/perf/baseline.json（入库，来自真实基准运行）；
// 结果：apps/benchmark/results/latest.json（pnpm test:perf 先跑运行器再跑本守卫）。
// 无结果/无基线时显式失败并提示先跑 test:perf，不静默跳过。
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { readUtf8, v2Root } from '../package/helpers'

interface ScenarioResult {
  scenario: string
  medianMs: number
  p95Ms: number
}

interface RunOutput {
  kind: string
  results: ScenarioResult[]
}

interface Baseline {
  threshold: number
  scenarios: Record<string, { medianMs: number }>
}

const baselinePath = resolve(import.meta.dirname, 'baseline.json')
const latestPath = resolve(v2Root, 'apps/benchmark/results/latest.json')

const REQUIRED_SCENARIOS = [
  'button-mount',
  'button-update',
  'input-update',
  'table-render',
  'table-sort',
  'bubble-list',
  'streaming',
  'dialog-cycle',
]

function readBaseline(): Baseline {
  if (!existsSync(baselinePath)) {
    throw new Error(`性能基线缺失：${baselinePath}（应由 Q03 基准运行数据入库）`)
  }
  return JSON.parse(readUtf8(baselinePath)) as Baseline
}

function readLatest(): RunOutput {
  if (!existsSync(latestPath)) {
    throw new Error(
      `基准结果缺失：${latestPath}。请先运行 pnpm test:perf 生成最近一次基准结果（不静默跳过）。`,
    )
  }
  return JSON.parse(readUtf8(latestPath)) as RunOutput
}

describe('性能回归守卫（中位数退化 >10% 阻止集成）', () => {
  it('基线覆盖计划 13.7 全部 8 场景且阈值为 10%', () => {
    const baseline = readBaseline()
    expect(Object.keys(baseline.scenarios).sort()).toEqual([...REQUIRED_SCENARIOS].sort())
    expect(baseline.threshold).toBe(0.1)
  })

  it('最近一次运行覆盖全部 8 场景（缺结果提示先跑 test:perf）', () => {
    const latest = readLatest()
    expect(latest.kind).toBe('v2-vapor')
    expect(latest.results.map((r) => r.scenario).sort()).toEqual([...REQUIRED_SCENARIOS].sort())
  })

  it('逐场景中位数退化不超过基线 10%', () => {
    const baseline = readBaseline()
    const latest = readLatest()
    const violations: string[] = []
    for (const id of REQUIRED_SCENARIOS) {
      const base = baseline.scenarios[id]
      const run = latest.results.find((r) => r.scenario === id)
      if (!base || !run) {
        violations.push(`${id}: 基线或结果缺失`)
        continue
      }
      const ratio = (run.medianMs - base.medianMs) / base.medianMs
      if (ratio > baseline.threshold) {
        violations.push(
          `${id}: 中位数 ${run.medianMs}ms 对基线 ${base.medianMs}ms 退化 ${(ratio * 100).toFixed(1)}%（>10%）`,
        )
      }
    }
    expect(violations).toEqual([])
  })
})
