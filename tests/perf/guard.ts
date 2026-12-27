// 性能回归守卫共享逻辑：既有 8 场景守卫（绝对中位数退化）与专项场景守卫
// （最小样本 best-of-n + 局部负载对照归一化相对判定）共用。
// 中位数/最小样本退化超过门槛（默认 10%，可按场景覆盖）判违规；基线/结果缺失显式记为违规。
import { existsSync, readFileSync } from 'node:fs'

export type PerfGuardMetric = 'median' | 'min' | 'best3'
export type PerfNormalization = 'none' | 'local' | 'global'

export interface PerfScenarioResult {
  scenario: string
  minMs?: number
  best3Ms?: number
  medianMs: number
  p95Ms?: number
  normalizedMin?: number
  normalizedBest3?: number
  normalizedMedian?: number
  controlMedianMs?: number
}

export interface PerfRunOutput {
  kind: string
  results: PerfScenarioResult[]
}

export interface PerfBaselineScenario {
  minMs?: number
  best3Ms?: number
  medianMs: number
  normalizedMin?: number
  normalizedBest3?: number
  normalizedMedian?: number
  controlMedianMs?: number
  /** 是否使用局部对照归一化；缺省 true。0.1ms 量化微基准可设为 false 保持原始中位数 + minDeltaMs。 */
  normalize?: boolean
  threshold?: number
  /** 守卫统计量：缺省继承基线 guardMetric，再缺省为 median（既有 8 场景口径不变）。 */
  guardMetric?: PerfGuardMetric
  /** 绝对增量下限（毫秒）：微基准噪声保护，仅当退化同时超过比例门槛与绝对下限才判违规。 */
  minDeltaMs?: number
}

export interface PerfBaseline {
  threshold: number
  /** 基线级默认守卫统计量；既有 8 场景基线未设置，保持 median。 */
  guardMetric?: PerfGuardMetric
  scenarios: Record<string, PerfBaselineScenario>
}

export interface RegressionEvaluation {
  checked: number
  violations: string[]
  /** 相对守卫使用的全局负载因子（全部场景原始退化比的上中位数）；绝对模式为 undefined。 */
  loadFactor?: number
  /** 实际采用的归一化方式：local（局部对照）/ global（全局负载因子）/ none（绝对）。 */
  normalization?: PerfNormalization
}

export interface RegressionOptions {
  /**
   * 相对守卫：优先使用结果与基线中的局部对照归一化指标（normalizedMin/normalizedMedian），
   * 抵消间歇性、非均匀的整机负载波动；若基线未记录局部对照指标，则回退为全部必检场景
   * 原始退化比（run/base）的上中位数作为全局负载因子。默认 false（既有 8 场景保持绝对 10% 口径）。
   */
  normalize?: boolean
}

function upperMedianOf(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)] ?? 1
}

function metricLabel(metric: PerfGuardMetric): string {
  if (metric === 'min') return '最小样本'
  if (metric === 'best3') return 'best-of-3 中位数'
  return '中位数'
}

/** 逐场景比较最近一次运行与基线，返回违规列表（空数组表示通过）。 */
export function evaluateRegression(
  baseline: PerfBaseline,
  latest: PerfRunOutput,
  requiredScenarios: readonly string[],
  options: RegressionOptions = {},
): RegressionEvaluation {
  const violations: string[] = []
  const pairs: Array<{
    id: string
    base: PerfBaselineScenario
    run: PerfScenarioResult
    metric: PerfGuardMetric
    rawBaseValue: number
    rawRunValue: number
    baseNorm?: number
    runNorm?: number
  }> = []
  for (const id of requiredScenarios) {
    const base = baseline.scenarios[id]
    const run = latest.results.find((result) => result.scenario === id)
    if (!base || !run) {
      violations.push(`${id}: 基线或结果缺失`)
      continue
    }
    const metric = base.guardMetric ?? baseline.guardMetric ?? 'median'
    const rawBaseValue =
      metric === 'min' ? base.minMs : metric === 'best3' ? base.best3Ms : base.medianMs
    const rawRunValue =
      metric === 'min' ? run.minMs : metric === 'best3' ? run.best3Ms : run.medianMs
    if (rawBaseValue === undefined || rawRunValue === undefined) {
      violations.push(`${id}: 基线或结果缺少${metricLabel(metric)}指标`)
      continue
    }
    const baseNorm =
      metric === 'min'
        ? base.normalizedMin
        : metric === 'best3'
          ? base.normalizedBest3
          : base.normalizedMedian
    const runNorm =
      metric === 'min'
        ? run.normalizedMin
        : metric === 'best3'
          ? run.normalizedBest3
          : run.normalizedMedian
    pairs.push({ id, base, run, metric, rawBaseValue, rawRunValue, baseNorm, runNorm })
  }

  const normalize = options.normalize === true
  const loadFactor = normalize
    ? upperMedianOf(pairs.map(({ rawBaseValue, rawRunValue }) => rawRunValue / rawBaseValue))
    : undefined
  const safeLoadFactor =
    loadFactor !== undefined && Number.isFinite(loadFactor) && loadFactor > 0 ? loadFactor : 1
  let localCount = 0

  for (const { id, base, run, metric, rawBaseValue, rawRunValue, baseNorm, runNorm } of pairs) {
    const limit = base.threshold ?? baseline.threshold
    const minDelta = base.minDeltaMs ?? 0
    const rawDelta = rawRunValue - rawBaseValue
    const rawDegradation = rawDelta / rawBaseValue
    const label = metricLabel(metric)
    if (normalize) {
      if (base.normalize === false) {
        if (rawDegradation > limit && rawDelta > minDelta) {
          violations.push(
            `${id}: ${label} ${rawRunValue}ms 对基线 ${rawBaseValue}ms 退化 ${(rawDegradation * 100).toFixed(1)}%（>${(limit * 100).toFixed(0)}%，未启用局部对照归一化）`,
          )
        }
        continue
      }
      if (baseNorm !== undefined && runNorm !== undefined) {
        localCount += 1
        const degradation = (runNorm - baseNorm) / baseNorm
        if (degradation > limit && rawDelta > minDelta) {
          const controlFactor =
            base.controlMedianMs !== undefined &&
            run.controlMedianMs !== undefined &&
            base.controlMedianMs > 0
              ? run.controlMedianMs / base.controlMedianMs
              : undefined
          const factorText =
            controlFactor !== undefined ? `，对照因子 ${controlFactor.toFixed(2)}` : ''
          violations.push(
            `${id}: ${label} 原始 ${rawRunValue}ms 对基线 ${rawBaseValue}ms（原始退化 ${(rawDegradation * 100).toFixed(1)}%），局部对照归一化 ${runNorm} 对基线 ${baseNorm} 退化 ${(degradation * 100).toFixed(1)}%（>${(limit * 100).toFixed(0)}%${factorText}）`,
          )
        }
        continue
      }
      if (baseNorm !== undefined && runNorm === undefined) {
        violations.push(`${id}: 结果缺少局部对照归一化指标`)
        continue
      }
      const normalizedBase = rawBaseValue * safeLoadFactor
      const degradation = (rawRunValue - normalizedBase) / normalizedBase
      if (degradation > limit && rawDelta > minDelta) {
        violations.push(
          `${id}: ${label} ${rawRunValue}ms 对基线 ${rawBaseValue}ms 原始退化 ${(rawDegradation * 100).toFixed(1)}%，负载归一化后退化 ${(degradation * 100).toFixed(1)}%（>${(limit * 100).toFixed(0)}%，负载因子 ${safeLoadFactor.toFixed(2)}）`,
        )
      }
      continue
    }
    if (rawDegradation > limit && rawDelta > minDelta) {
      violations.push(
        `${id}: ${label} ${rawRunValue}ms 对基线 ${rawBaseValue}ms 退化 ${(rawDegradation * 100).toFixed(1)}%（>${(limit * 100).toFixed(0)}%）`,
      )
    }
  }
  const normalization: PerfNormalization = normalize
    ? localCount > 0
      ? 'local'
      : 'global'
    : 'none'
  return loadFactor === undefined
    ? { checked: requiredScenarios.length, violations, normalization }
    : { checked: requiredScenarios.length, violations, loadFactor, normalization }
}

/** 读取 JSON 文件；缺失或解析失败显式抛错（不静默跳过）。 */
export function readJsonFile<T>(filePath: string, label: string, hint?: string): T {
  if (!existsSync(filePath)) {
    throw new Error(`${label}缺失：${filePath}${hint ? `。${hint}` : ''}（不静默跳过）`)
  }
  try {
    return JSON.parse(readFileSync(filePath, 'utf-8')) as T
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    throw new Error(`${label}解析失败：${filePath}：${message}`)
  }
}
