export const FROZEN_PLAYWRIGHT_VERSION: string
export const PLAYWRIGHT_BROWSERS: string[]
export function parseBrowserArg(value?: string): string[]
export function readCatalogPlaywrightVersion(projectRoot?: string): string | null
export function resolveInstalledPlaywrightVersion(projectRoot?: string): string | null
export function buildInstallArgs(input: { browsers: string[]; withDeps: boolean }): string[]
export function verifyFrozenVersion(projectRoot?: string): {
  catalog: string | null
  installed: string | null
  frozen: string
  ok: boolean
  errors: string[]
}
export function main(argv?: string[]): number
