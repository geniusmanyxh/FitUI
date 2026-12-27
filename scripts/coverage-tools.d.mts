export interface LcovRecord {
  file: string
  linesFound: number
  linesHit: number
  branchesFound: number
  branchesHit: number
  functionsFound: number
  functionsHit: number
}

export interface ToolsCoverageResult {
  files: LcovRecord[]
  linesFound: number
  linesHit: number
  percent: number
}

export interface ToolsCoverageEvaluation extends ToolsCoverageResult {
  threshold: number
  ok: boolean
}

export const DEFAULT_LCOV_PATH: string
export const DEFAULT_INCLUDE_PREFIX: string
export const DEFAULT_THRESHOLD: number
export const TARGET_THRESHOLD: number

export function normalizeLcovPath(file: string): string
export function parseLcov(text: string): LcovRecord[]
export function computeToolsCoverage(
  records: LcovRecord[],
  options?: { includePrefix?: string },
): ToolsCoverageResult
export function evaluateToolsCoverage(
  records: LcovRecord[],
  options?: { includePrefix?: string; threshold?: number },
): ToolsCoverageEvaluation
export function formatToolsCoverageReport(result: ToolsCoverageEvaluation): string
export function main(
  argv?: string[],
  options?: {
    root?: string
    logger?: { log: (...args: unknown[]) => void; error: (...args: unknown[]) => void }
  },
): number
