export interface DocsNavEntry {
  name: string
  dir: string
  docs: string
  description: string
  examples: string[]
  status: string
}

export interface DocsNav {
  package: string
  kind: string
  categories: Record<string, DocsNavEntry[]>
}

export interface CoverageResult {
  covered: string[]
  pending: string[]
  missing: string[]
}

export function parseInventoryDirs(md: string): string[]
export function checkCoverage(
  dirs: string[],
  nav: DocsNav,
  existingDocs: string[],
  pending: string[],
): CoverageResult
export function main(): void
