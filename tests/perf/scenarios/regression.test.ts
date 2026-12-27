// E03 专项性能场景回归守卫：基线 tests/perf/scenarios-baseline.json（真实运行入库，
// 禁止脚本自动覆盖）；结果 apps/benchmark/results/scenarios-latest.json
// （pnpm test:perf:scenarios 先跑运行器再跑本守卫）。缺失基线/结果显式失败，不静默跳过。
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { SPECIAL_SCENARIOS } from '../../../apps/benchmark/scenarios-list.mjs'
import { v2Root } from '../../package/helpers'
import { evaluateRegression, readJsonFile, type PerfBaseline, type PerfRunOutput } from '../guard'

interface ScenarioBaseline extends PerfBaseline {
  source: string
  date: string
  environment: {
    node: string
    platform: string
    cpu: string
    cores: number
    totalMemGB: number
    browser: string
    vue: string
  }
  methodology: {
    warmup: number
    runs: number
    median: string
    p95: string
    animationsDisabled: boolean
    fontsAwaited: boolean
    deterministicData: boolean
  }
  thresholdRationale: string
  scenarios: Record<
    string,
    {
      medianMs: number
      p95Ms: number
      samplesMs: number[]
      dataScale: string
      threshold?: number
      minDeltaMs?: number
    }
  >
}

interface ScenarioRunOutput extends PerfRunOutput {
  results: Array<{
    scenario: string
    warmup: number
    runs: number
    medianMs: number
    p95Ms: number
    samplesMs: number[]
  }>
}

const baselinePath = resolve(import.meta.dirname, '../scenarios-baseline.json')
const latestPath = resolve(v2Root, 'apps/benchmark/results/scenarios-latest.json')
const REQUIRED_SCENARIOS = SPECIAL_SCENARIOS.map((scenario) => scenario.id)

function readBaseline(): ScenarioBaseline {
  return readJsonFile<ScenarioBaseline>(
    baselinePath,
    '专项性能基线',
    '应由 E03 真实基准运行数据入库',
  )
}

function readLatest(): ScenarioRunOutput {
  return readJsonFile<ScenarioRunOutput>(
    latestPath,
    '专项性能结果',
    '请先运行 pnpm test:perf:scenarios 生成最近一次专项基准结果',
  )
}

describe('专项性能场景回归守卫（中位数退化超过门槛阻止集成）', () => {
  it('基线覆盖全部 20 个专项场景并记录环境、口径与门槛依据', () => {
    const baseline = readBaseline()
    expect(Object.keys(baseline.scenarios).sort()).toEqual([...REQUIRED_SCENARIOS].sort())
    expect(REQUIRED_SCENARIOS).toHaveLength(20)
    expect(baseline.threshold).toBeGreaterThan(0)
    expect(baseline.threshold).toBeLessThanOrEqual(1)
    expect(baseline.thresholdRationale.length).toBeGreaterThan(20)
    expect(baseline.environment.browser).toMatch(/chromium/)
    expect(baseline.environment.cpu.length).toBeGreaterThan(0)
    expect(baseline.environment.node).toMatch(/^v\d+/)
    expect(baseline.methodology.warmup).toBe(3)
    expect(baseline.methodology.runs).toBe(10)
    expect(baseline.methodology.median).toContain('upper-median')
    expect(baseline.methodology.p95).toContain('nearest-rank')
    for (const id of REQUIRED_SCENARIOS) {
      const scenario = baseline.scenarios[id]
      expect(scenario, `基线缺少场景 ${id}`).toBeDefined()
      expect(scenario?.medianMs).toBeGreaterThan(0)
      expect(scenario?.p95Ms).toBeGreaterThanOrEqual(scenario?.medianMs ?? 0)
      expect(scenario?.samplesMs).toHaveLength(10)
      expect(scenario?.dataScale.length).toBeGreaterThan(0)
      if (scenario?.threshold !== undefined) {
        expect(scenario.threshold).toBeGreaterThan(0)
        expect(scenario.threshold).toBeLessThanOrEqual(1)
      }
      if (scenario?.minDeltaMs !== undefined) expect(scenario.minDeltaMs).toBeGreaterThan(0)
    }
  })

  it('最近一次专项运行覆盖全部 20 场景（缺结果显式失败提示先跑 test:perf:scenarios）', () => {
    const latest = readLatest()
    expect(latest.kind).toBe('v2-vapor-scenarios')
    expect(latest.results.map((result) => result.scenario).sort()).toEqual(
      [...REQUIRED_SCENARIOS].sort(),
    )
    for (const result of latest.results) {
      expect(result.warmup).toBe(3)
      expect(result.runs).toBe(10)
      expect(result.samplesMs).toHaveLength(10)
      expect(Number.isFinite(result.medianMs)).toBe(true)
      expect(Number.isFinite(result.p95Ms)).toBe(true)
    }
  })

  it('逐场景中位数退化不超过基线门槛（负载因子归一化相对守卫 + 逐场景门槛 + 微基准绝对下限）', () => {
    const baseline = readBaseline()
    const latest = readLatest()
    const { checked, violations, loadFactor } = evaluateRegression(
      baseline,
      latest,
      REQUIRED_SCENARIOS,
      { normalize: true },
    )
    expect(checked).toBe(20)
    expect(loadFactor).toBeGreaterThan(0)
    expect(Number.isFinite(loadFactor)).toBe(true)
    expect(violations).toEqual([])
  })
})
