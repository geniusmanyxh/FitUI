export const WARMUP: number
export const RUNS: number

export interface BenchmarkMethodology {
  warmup: number
  runs: number
  median: string
  p95: string
  animationsDisabled: boolean
  fontsAwaited: boolean
  deterministicData: boolean
}

export const METHODOLOGY: BenchmarkMethodology

export interface SampleSummary {
  medianMs: number
  p95Ms: number
  samplesMs: number[]
}

export function roundMs(value: number): number
export function upperMedian(sorted: readonly number[]): number
export function nearestRankP95(sorted: readonly number[]): number
export function summarizeSamples(samples: readonly number[]): SampleSummary
