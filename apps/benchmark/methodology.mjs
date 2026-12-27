// E03 性能基准统一测量口径（M2）：
// 预热 3 次 + 正式 10 次；中位数取上中位数（升序 sorted[floor(n/2)]，n=10 为第 6 个样本）；
// P95 取 nearest-rank（升序 sorted[ceil(n*0.95)-1]，n=10 为样本最大值）。
// 现有 8 场景、专项场景与 C09 Table 运行器统一复用本模块，输出 JSON 的 methodology 显式记录定义。
export const WARMUP = 3
export const RUNS = 10
export const RATIO_PRECISION = 4

export const METHODOLOGY = {
  warmup: WARMUP,
  runs: RUNS,
  median: 'upper-median：样本升序排序后取 sorted[floor(n/2)]（n=10 时第 6 个样本）',
  p95: 'nearest-rank：样本升序排序后取 sorted[ceil(n*0.95)-1]（n=10 时样本最大值）',
  min: 'best-of-n：样本升序排序后取 sorted[0]（专项场景守卫稳健统计量，抗共享负载尖峰）',
  best3:
    'best-of-3 median：样本升序排序后取前 3 个最小样本的中位数（sorted[1]，n<3 时取可用样本上中位），兼顾抗单点极快样本与抗尾部慢尖峰',
  control:
    '局部负载对照：每个正式样本前后各执行一次确定性 DOM/JS 对照函数（不依赖被测组件），取两次耗时较小值作为该样本局部对照；归一化样本 = 样本耗时 / 局部对照耗时（保留 4 位小数），守卫以归一化最小样本/中位数与基线比较',
  animationsDisabled: true,
  fontsAwaited: true,
  deterministicData: true,
}

/** 毫秒值保留两位小数。 */
export function roundMs(value) {
  return Math.round(value * 100) / 100
}

/** 归一化比值保留四位小数。 */
export function roundRatio(value) {
  return Math.round(value * 10 ** RATIO_PRECISION) / 10 ** RATIO_PRECISION
}

function assertFiniteSamples(samples, label) {
  if (!Array.isArray(samples) || samples.length === 0) {
    throw new Error(`${label} 需要非空样本数组`)
  }
  for (const value of samples) {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      throw new Error(`${label} 样本必须为有限数值：${String(value)}`)
    }
  }
}

function assertSortedSamples(sorted, label) {
  assertFiniteSamples(sorted, label)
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

/** best-of-3 median：升序样本取前 3 个最小样本的中位数（n<3 时取可用样本上中位）。 */
export function bestOf3Median(sorted) {
  assertSortedSamples(sorted, 'bestOf3Median')
  return sorted[Math.floor(Math.min(3, sorted.length) / 2)]
}

/** 汇总正式样本：最小样本、best-of-3 中位数、中位数、P95 与原始顺序样本（均保留两位小数）。 */
export function summarizeSamples(samples) {
  assertFiniteSamples(samples, 'summarizeSamples')
  const sorted = [...samples].sort((a, b) => a - b)
  return {
    minMs: roundMs(sorted[0]),
    best3Ms: roundMs(bestOf3Median(sorted)),
    medianMs: roundMs(upperMedian(sorted)),
    p95Ms: roundMs(nearestRankP95(sorted)),
    samplesMs: samples.map(roundMs),
  }
}

/** 汇总归一化比值样本：最小比值、best-of-3 中位比值、上中位比值、P95 比值与原始顺序样本（保留四位小数）。 */
export function summarizeRatios(samples) {
  assertFiniteSamples(samples, 'summarizeRatios')
  const sorted = [...samples].sort((a, b) => a - b)
  return {
    minRatio: roundRatio(sorted[0]),
    best3Ratio: roundRatio(bestOf3Median(sorted)),
    medianRatio: roundRatio(upperMedian(sorted)),
    p95Ratio: roundRatio(nearestRankP95(sorted)),
    samplesRatio: samples.map(roundRatio),
  }
}
