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
    min: string
    control: string
    animationsDisabled: boolean
    fontsAwaited: boolean
    deterministicData: boolean
  }
  thresholdRationale: string
  scenarios: Record<
    string,
    {
      minMs?: number
      best3Ms?: number
      medianMs: number
      p95Ms: number
      samplesMs: number[]
      normalizedMin?: number
      normalizedBest3?: number
      normalizedMedian?: number
      controlMedianMs?: number
      dataScale: string
      guardMetric?: 'median' | 'min' | 'best3'
      normalize?: boolean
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
    minMs?: number
    best3Ms?: number
    medianMs: number
    p95Ms: number
    samplesMs: number[]
    controlBeforeSamplesMs?: number[]
    controlAfterSamplesMs?: number[]
    controlSamplesMs?: number[]
    controlMinMs?: number
    controlMedianMs?: number
    normalizedSamples?: number[]
    normalizedMin?: number
    normalizedBest3?: number
    normalizedMedian?: number
    normalizedP95?: number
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

describe('专项性能场景回归守卫（最小样本退化超过门槛阻止集成）', () => {
  it('基线覆盖全部 20 个专项场景并记录环境、口径、最小样本与门槛依据', () => {
    const baseline = readBaseline()
    expect(Object.keys(baseline.scenarios).sort()).toEqual([...REQUIRED_SCENARIOS].sort())
    expect(REQUIRED_SCENARIOS).toHaveLength(20)
    expect(baseline.threshold).toBeGreaterThan(0)
    expect(baseline.threshold).toBeLessThanOrEqual(1)
    expect(baseline.guardMetric).toBe('min')
    expect(baseline.thresholdRationale.length).toBeGreaterThan(20)
    expect(baseline.environment.browser).toMatch(/chromium/)
    expect(baseline.environment.cpu.length).toBeGreaterThan(0)
    expect(baseline.environment.node).toMatch(/^v\d+/)
    expect(baseline.methodology.warmup).toBe(3)
    expect(baseline.methodology.runs).toBe(10)
    expect(baseline.methodology.median).toContain('upper-median')
    expect(baseline.methodology.p95).toContain('nearest-rank')
    expect(baseline.methodology.min).toContain('best-of-n')
    expect(baseline.methodology.best3).toContain('best-of-3')
    expect(baseline.methodology.control).toContain('局部负载对照')
    for (const id of REQUIRED_SCENARIOS) {
      const scenario = baseline.scenarios[id]
      expect(scenario, `基线缺少场景 ${id}`).toBeDefined()
      expect(scenario?.medianMs).toBeGreaterThan(0)
      expect(scenario?.p95Ms).toBeGreaterThanOrEqual(scenario?.medianMs ?? 0)
      expect(scenario?.samplesMs).toHaveLength(10)
      expect(scenario?.minMs).toBeDefined()
      expect(scenario?.minMs).toBeGreaterThanOrEqual(0)
      expect(scenario?.best3Ms).toBeDefined()
      expect(scenario?.best3Ms).toBeGreaterThanOrEqual(0)
      if (scenario?.guardMetric === 'min') expect(scenario?.minMs).toBeGreaterThan(0)
      if (scenario?.guardMetric === 'best3') expect(scenario?.best3Ms).toBeGreaterThan(0)
      expect(scenario?.controlMedianMs).toBeGreaterThan(0)
      if (scenario?.normalize !== false) {
        expect(scenario?.normalizedMedian).toBeGreaterThan(0)
        if (scenario?.guardMetric === 'min') expect(scenario?.normalizedMin).toBeGreaterThan(0)
        if (scenario?.guardMetric === 'best3') expect(scenario?.normalizedBest3).toBeGreaterThan(0)
      }
      expect(scenario?.dataScale.length).toBeGreaterThan(0)
      if (scenario?.threshold !== undefined) {
        expect(scenario.threshold).toBeGreaterThan(0)
        expect(scenario.threshold).toBeLessThanOrEqual(1)
      }
      if (scenario?.minDeltaMs !== undefined) expect(scenario.minDeltaMs).toBeGreaterThan(0)
    }
    expect(baseline.scenarios['form-update-100']?.guardMetric).toBe('median')
    expect(baseline.scenarios['form-update-100']?.normalize).toBe(false)
    expect(baseline.scenarios['form-update-100']?.medianMs).toBeGreaterThan(0)
    expect(baseline.scenarios['table-large-sort-10000']?.guardMetric).toBe('best3')
    expect(baseline.scenarios['table-large-sort-10000']?.best3Ms).toBeGreaterThan(0)
    expect(baseline.scenarios['table-large-sort-10000']?.normalizedBest3).toBeGreaterThan(0)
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
      expect(Number.isFinite(result.minMs)).toBe(true)
      expect(Number.isFinite(result.best3Ms)).toBe(true)
      expect(Number.isFinite(result.medianMs)).toBe(true)
      expect(Number.isFinite(result.p95Ms)).toBe(true)
      expect(result.controlBeforeSamplesMs).toHaveLength(10)
      expect(result.controlAfterSamplesMs).toHaveLength(10)
      expect(result.controlSamplesMs).toHaveLength(10)
      expect(result.normalizedSamples).toHaveLength(10)
      expect(Number.isFinite(result.normalizedMin)).toBe(true)
      expect(Number.isFinite(result.normalizedBest3)).toBe(true)
      expect(Number.isFinite(result.normalizedMedian)).toBe(true)
      expect(result.controlMedianMs).toBeGreaterThan(0)
    }
  })

  it('逐场景退化不超过基线门槛（最小样本 best-of-n + 局部对照归一化 + 逐场景门槛 + 微基准绝对下限）', () => {
    const baseline = readBaseline()
    const latest = readLatest()
    const { checked, violations, loadFactor, normalization } = evaluateRegression(
      baseline,
      latest,
      REQUIRED_SCENARIOS,
      { normalize: true },
    )
    expect(checked).toBe(20)
    expect(normalization).toBe('local')
    expect(loadFactor).toBeGreaterThan(0)
    expect(Number.isFinite(loadFactor)).toBe(true)
    expect(violations).toEqual([])
  })
})
