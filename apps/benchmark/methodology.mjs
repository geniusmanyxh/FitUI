// E03 性能基准统一测量口径（M2）：
// 预热 3 次 + 正式 10 次；中位数取上中位数（升序 sorted[floor(n/2)]，n=10 为第 6 个样本）；
// P95 取 nearest-rank（升序 sorted[ceil(n*0.95)-1]，n=10 为样本最大值）。
// 现有 8 场景、专项场景与 C09 Table 运行器统一复用本模块，输出 JSON 的 methodology 显式记录定义。
export const WARMUP = 3
export const RUNS = 10

export const METHODOLOGY = {
  warmup: WARMUP,
  runs: RUNS,
  median: 'upper-median：样本升序排序后取 sorted[floor(n/2)]（n=10 时第 6 个样本）',
  p95: 'nearest-rank：样本升序排序后取 sorted[ceil(n*0.95)-1]（n=10 时样本最大值）',
  animationsDisabled: true,
  fontsAwaited: true,
  deterministicData: true,
}

/** 毫秒值保留两位小数。 */
export function roundMs(value) {
  return Math.round(value * 100) / 100
}

function assertSortedSamples(sorted, label) {
  if (!Array.isArray(sorted) || sorted.length === 0) {
    throw new Error(`${label} 需要非空样本数组`)
  }
  for (const value of sorted) {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      throw new Error(`${label} 样本必须为有限数值：${String(value)}`)
    }
  }
}

/** 上中位数：升序样本取 sorted[floor(n/2)]（偶数样本取上中位，n=10 为第 6 个）。 */
export function upperMedian(sorted) {
  assertSortedSamples(sorted, 'upperMedian')
  return sorted[Math.floor(sorted.length / 2)]
}

/** nearest-rank P95：升序样本取 sorted[ceil(n*0.95)-1]（n=10 即样本最大值）。 */
export function nearestRankP95(sorted) {
  assertSortedSamples(sorted, 'nearestRankP95')
  const rank = Math.ceil(sorted.length * 0.95)
  return sorted[Math.min(sorted.length - 1, Math.max(0, rank - 1))]
}

/** 汇总正式样本：中位数、P95 与原始顺序样本（均保留两位小数）。 */
export function summarizeSamples(samples) {
  if (!Array.isArray(samples) || samples.length === 0) {
    throw new Error('summarizeSamples 需要非空样本数组')
  }
  for (const value of samples) {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      throw new Error(`summarizeSamples 样本必须为有限数值：${String(value)}`)
    }
  }
  const sorted = [...samples].sort((a, b) => a - b)
  return {
    medianMs: roundMs(upperMedian(sorted)),
    p95Ms: roundMs(nearestRankP95(sorted)),
    samplesMs: samples.map(roundMs),
  }
}
