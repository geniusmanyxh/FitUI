export const WARMUP: number
export const RUNS: number
export const RATIO_PRECISION: number

export interface BenchmarkMethodology {
  warmup: number
  runs: number
  median: string
  p95: string
  min: string
  best3: string
  control: string
  animationsDisabled: boolean
  fontsAwaited: boolean
  deterministicData: boolean
}

export const METHODOLOGY: BenchmarkMethodology

export interface SampleSummary {
  minMs: number
  best3Ms: number
  medianMs: number
  p95Ms: number
  samplesMs: number[]
}

export interface RatioSummary {
  minRatio: number
  best3Ratio: number
  medianRatio: number
  p95Ratio: number
  samplesRatio: number[]
}

export function roundMs(value: number): number
export function roundRatio(value: number): number
export function upperMedian(sorted: readonly number[]): number
export function nearestRankP95(sorted: readonly number[]): number
export function bestOf3Median(sorted: readonly number[]): number
export function summarizeSamples(samples: readonly number[]): SampleSummary
export function summarizeRatios(samples: readonly number[]): RatioSummary
