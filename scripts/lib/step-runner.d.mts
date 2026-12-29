export interface StepDefinition {
  label: string
  args: string[]
  group?: string
  optionalScript?: boolean
  skipReason?: string
}

export type StepInput = [string, string[]] | StepDefinition

export interface StepResult {
  label: string
  args: string[]
  status: number | null
  signal: string | null
  error?: string
  durationMs: number
}

export interface SkippedStep {
  label: string
  reason: string
}

export interface SpawnOutcome {
  status?: number | null
  signal?: string | null
  error?: unknown
}

export interface RunStepsOptions {
  label: string
  steps: StepInput[]
  root: string
  env?: Record<string, string | undefined>
  selected?: Set<string> | null
  skipped?: SkippedStep[]
  summaryFile?: string | null
  spawn?: (command: string, args: string[], options: Record<string, unknown>) => SpawnOutcome
  logger?: { log: (...args: unknown[]) => void; error: (...args: unknown[]) => void }
  command?: string
  shell?: boolean
}

export interface RunStepsResult {
  ok: boolean
  exitCode: number
  results: StepResult[]
  summary: string
}

export function normalizeStep(step: StepInput): StepDefinition
export function parseStepsArg(
  argv: string[],
  knownLabels: string[],
): { selected: Set<string> | null; error: string | null }
export function resolveExitCode(results: Pick<StepResult, 'status'>[], activeCount: number): number
export function formatSummary(input: {
  label: string
  steps: StepInput[]
  results: StepResult[]
  selected?: Set<string> | null
  skipped?: SkippedStep[]
  exitCode: number
}): string
export function runSteps(options: RunStepsOptions): RunStepsResult
