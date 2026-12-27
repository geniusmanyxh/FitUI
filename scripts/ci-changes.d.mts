export interface ChangeSummary {
  any: boolean
  code: boolean
  docs: boolean
  browser: boolean
  consumer: boolean
  perf: boolean
  full: boolean
}

export const CHANGE_PATTERNS: Record<
  'code' | 'docs' | 'browser' | 'consumer' | 'perf' | 'full',
  string[]
>

export function globToRegExp(pattern: string): RegExp
export function matchesPattern(file: string, pattern: string): boolean
export function classifyChanges(files: string[], options?: { full?: boolean }): ChangeSummary
export function resolveChangedFiles(options?: {
  base?: string | null
  head?: string | null
  cwd?: string
  spawn?: (...args: unknown[]) => unknown
}): { files: string[]; full: boolean; reason?: string }
export function readGitHubEvent(env?: Record<string, string | undefined>): {
  base?: string
  head?: string
  full: boolean
  reason?: string
}
export function writeGitHubOutput(file: string, summary: ChangeSummary): void
export function main(argv?: string[]): number
