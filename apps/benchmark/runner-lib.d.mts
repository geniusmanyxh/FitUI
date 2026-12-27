import type { BenchmarkMethodology } from './methodology.mjs'

export interface BenchPage {
  goto(url: string): Promise<unknown>
  waitForFunction(expression: string): Promise<unknown>
  evaluate<T = unknown>(expression: string | (() => T)): Promise<T>
}

export interface BenchBrowser {
  version(): string
  close(): Promise<void>
  newPage(): Promise<BenchPage>
}

export interface BenchTooling {
  rootRequire: NodeRequire
  createServer: (options: Record<string, unknown>) => Promise<{
    listen: () => Promise<void>
    close: () => Promise<void>
  }>
  vue: () => unknown
  chromium: { launch: () => Promise<BenchBrowser> }
}

export interface BenchEnvironment {
  node: string
  platform: string
  cpu: string
  cores: number
  totalMemGB: number
  browser: string
  vue: string
}

export interface ScenarioMemory {
  supported: boolean
  source: string
  heapAfterRunBytes: Array<number | null>
  trendBytes: number | null
}

export interface ScenarioMeasurement {
  scenario: string
  warmup: number
  runs: number
  minMs: number
  best3Ms: number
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
  memory: ScenarioMemory
}

export interface BenchOutput {
  kind: string
  date: string
  port: number
  environment: BenchEnvironment
  methodology: BenchmarkMethodology
  results: ScenarioMeasurement[]
}

export function loadBenchTooling(v2Root: string): Promise<BenchTooling>
export function startBenchServer(options: {
  root: string
  port: number
  createServer: BenchTooling['createServer']
  vue: BenchTooling['vue']
  legacyRoot?: string | null
  legacy?: boolean
  v2Root: string
  rootRequire: NodeRequire
}): Promise<{ listen: () => Promise<void>; close: () => Promise<void> }>
export function buildEnvironment(browser: BenchBrowser, rootRequire: NodeRequire): BenchEnvironment
export function measureControl(page: BenchPage): Promise<number>
export function measureScenario(
  page: BenchPage,
  scenario: { id: string; url: string },
  options: { port: number; warmup?: number; runs?: number; control?: boolean },
): Promise<ScenarioMeasurement>
export function writeResults(
  output: BenchOutput,
  options: { resultsDir: string; latestName: string; stampPrefix?: string; cwd: string },
): { stamp: string; stampFile: string; latestFile: string }
