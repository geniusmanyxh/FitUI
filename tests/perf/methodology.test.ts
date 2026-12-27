// M2 统一测量口径单测：预热 3 次 + 正式 10 次；上中位数（n=10 第 6 个样本）与
// nearest-rank P95（n=10 即样本最大值）；空样本/非有限值显式抛错。
import { describe, expect, it } from 'vitest'
import {
  METHODOLOGY,
  RUNS,
  WARMUP,
  bestOf3Median,
  nearestRankP95,
  roundMs,
  roundRatio,
  summarizeRatios,
  summarizeSamples,
  upperMedian,
} from '../../apps/benchmark/methodology.mjs'

describe('性能测量口径（M2）', () => {
  it('预热 3 次、正式 10 次，并在方法论中显式记录中位数、P95、最小样本与局部对照定义', () => {
    expect(WARMUP).toBe(3)
    expect(RUNS).toBe(10)
    expect(METHODOLOGY.warmup).toBe(3)
    expect(METHODOLOGY.runs).toBe(10)
    expect(METHODOLOGY.median).toContain('upper-median')
    expect(METHODOLOGY.p95).toContain('nearest-rank')
    expect(METHODOLOGY.min).toContain('best-of-n')
    expect(METHODOLOGY.min).toContain('sorted[0]')
    expect(METHODOLOGY.best3).toContain('best-of-3')
    expect(METHODOLOGY.best3).toContain('sorted[1]')
    expect(METHODOLOGY.control).toContain('局部负载对照')
    expect(METHODOLOGY.control).toContain('归一化样本')
    expect(METHODOLOGY.animationsDisabled).toBe(true)
    expect(METHODOLOGY.fontsAwaited).toBe(true)
    expect(METHODOLOGY.deterministicData).toBe(true)
  })

  it('上中位数：偶数样本取第 n/2+1 个，奇数样本取中间', () => {
    expect(upperMedian([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])).toBe(6)
    expect(upperMedian([1, 2, 3])).toBe(2)
    expect(upperMedian([5])).toBe(5)
  })

  it('P95 采用 nearest-rank：n=10 时等于样本最大值', () => {
    const sorted = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
    expect(nearestRankP95(sorted)).toBe(10)
    expect(nearestRankP95(Array.from({ length: 20 }, (_, i) => i + 1))).toBe(19)
    expect(nearestRankP95([42])).toBe(42)
  })

  it('bestOf3Median 取前 3 个最小样本的中位数，样本不足 3 个时取可用样本上中位', () => {
    expect(bestOf3Median([1, 2, 3, 4, 5])).toBe(2)
    expect(bestOf3Median([1, 3, 5])).toBe(3)
    expect(bestOf3Median([10, 20])).toBe(20)
    expect(bestOf3Median([42])).toBe(42)
    expect(() => bestOf3Median([])).toThrow()
  })

  it('summarizeSamples 输出最小样本、best-of-3 中位数、中位数、P95 与原始顺序样本（保留两位小数）', () => {
    const samples = [10.126, 5.554, 8, 9, 7, 6, 4, 3, 2, 1]
    const summary = summarizeSamples(samples)
    expect(summary.minMs).toBe(1)
    expect(summary.best3Ms).toBe(2)
    expect(summary.medianMs).toBe(6)
    expect(summary.p95Ms).toBe(10.13)
    expect(summary.samplesMs).toEqual([10.13, 5.55, 8, 9, 7, 6, 4, 3, 2, 1])
  })

  it('空样本或非有限值显式抛错（不得静默产出 NaN）', () => {
    expect(() => summarizeSamples([])).toThrow()
    expect(() => summarizeSamples([1, Number.NaN])).toThrow()
    expect(() => summarizeSamples([1, Number.POSITIVE_INFINITY])).toThrow()
    expect(() => upperMedian([])).toThrow()
    expect(() => nearestRankP95([])).toThrow()
  })

  it('summarizeRatios 输出最小比值、best-of-3 中位比值、上中位比值、P95 比值与原始顺序样本（保留四位小数）', () => {
    const ratios = [1.23456, 0.98765, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8]
    const summary = summarizeRatios(ratios)
    expect(summary.minRatio).toBe(0.9877)
    expect(summary.best3Ratio).toBe(1.1)
    expect(summary.medianRatio).toBe(1.4)
    expect(summary.p95Ratio).toBe(1.8)
    expect(summary.samplesRatio).toEqual([1.2346, 0.9877, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8])
  })

  it('summarizeRatios 空样本或非有限值显式抛错', () => {
    expect(() => summarizeRatios([])).toThrow()
    expect(() => summarizeRatios([1, Number.NaN])).toThrow()
    expect(() => summarizeRatios([1, Number.POSITIVE_INFINITY])).toThrow()
  })

  it('roundMs 保留两位小数，roundRatio 保留四位小数', () => {
    expect(roundMs(1.234)).toBe(1.23)
    expect(roundMs(1.236)).toBe(1.24)
    expect(roundRatio(0.123456)).toBe(0.1235)
    expect(roundRatio(1.23456)).toBe(1.2346)
  })
})
