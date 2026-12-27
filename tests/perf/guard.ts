// 性能回归守卫共享逻辑：既有 8 场景守卫（绝对中位数退化）与专项场景守卫
// （可选负载因子归一化相对守卫）共用。
// 中位数退化超过门槛（默认 10%，可按场景覆盖）判违规；基线/结果缺失显式记为违规。
import { existsSync, readFileSync } from 'node:fs'

export interface PerfScenarioResult {
  scenario: string
  medianMs: number
  p95Ms?: number
}

export interface PerfRunOutput {
  kind: string
  results: PerfScenarioResult[]
}

export interface PerfBaselineScenario {
  medianMs: number
  threshold?: number
  /** 绝对增量下限（毫秒）：微基准噪声保护，仅当退化同时超过比例门槛与绝对下限才判违规。 */
  minDeltaMs?: number
}

export interface PerfBaseline {
  threshold: number
  scenarios: Record<string, PerfBaselineScenario>
}

export interface RegressionEvaluation {
  checked: number
  violations: string[]
  /** 相对守卫使用的负载因子（全部场景原始退化比的上中位数）；绝对模式为 undefined。 */
  loadFactor?: number
}

export interface RegressionOptions {
  /**
   * 相对守卫：以全部必检场景原始退化比（run/base）的上中位数作为本机负载因子，
   * 逐场景比较归一化退化比（ratio / loadFactor）。用于抵消整机负载波动，
   * 同时保留单场景回归检出能力。默认 false（既有 8 场景保持绝对 10% 口径）。
   */
  normalize?: boolean
}

function upperMedianOf(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)] ?? 1
}

/** 逐场景比较最近一次运行中位数与基线，返回违规列表（空数组表示通过）。 */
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
  }> = []
  for (const id of requiredScenarios) {
    const base = baseline.scenarios[id]
    const run = latest.results.find((result) => result.scenario === id)
    if (!base || !run) {
      violations.push(`${id}: 基线或结果缺失`)
      continue
    }
    pairs.push({ id, base, run })
  }

  const normalize = options.normalize === true
  const loadFactor = normalize
    ? upperMedianOf(pairs.map(({ base, run }) => run.medianMs / base.medianMs))
    : undefined
  const safeLoadFactor =
    loadFactor !== undefined && Number.isFinite(loadFactor) && loadFactor > 0 ? loadFactor : 1

  for (const { id, base, run } of pairs) {
    const limit = base.threshold ?? baseline.threshold
    const delta = run.medianMs - base.medianMs
    const rawDegradation = delta / base.medianMs
    const normalizedBase = base.medianMs * safeLoadFactor
    const degradation = normalize
      ? (run.medianMs - normalizedBase) / normalizedBase
      : rawDegradation
    const minDelta = base.minDeltaMs ?? 0
    if (degradation > limit && delta > minDelta) {
      if (normalize) {
        violations.push(
          `${id}: 中位数 ${run.medianMs}ms 对基线 ${base.medianMs}ms 原始退化 ${(rawDegradation * 100).toFixed(1)}%，负载归一化后退化 ${(degradation * 100).toFixed(1)}%（>${(limit * 100).toFixed(0)}%，负载因子 ${safeLoadFactor.toFixed(2)}）`,
        )
      } else {
        violations.push(
          `${id}: 中位数 ${run.medianMs}ms 对基线 ${base.medianMs}ms 退化 ${(degradation * 100).toFixed(1)}%（>${(limit * 100).toFixed(0)}%）`,
        )
      }
    }
  }
  return loadFactor === undefined
    ? { checked: requiredScenarios.length, violations }
    : { checked: requiredScenarios.length, violations, loadFactor }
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
