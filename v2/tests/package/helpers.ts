import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

export const v2Root = resolve(import.meta.dirname, '../..')
export const fixtureRoot = resolve(v2Root, 'tests/fixtures/build-probe')
export const packageName = '@fit-fixtures/build-probe'

export function readUtf8(file: string): string {
  return readFileSync(file, 'utf-8')
}

export interface CliResult {
  status: number | null
  stdout: string
  stderr: string
}

/** 以真实 Node 原生执行 CLI（非 vitest 转换），统一 UTF-8 环境。 */
export function runCli(script: string, args: string[], cwd: string = v2Root): CliResult {
  const result = spawnSync(process.execPath, [resolve(v2Root, script), ...args], {
    cwd,
    encoding: 'utf-8',
    env: { ...process.env, LANG: 'en_US.UTF-8', LC_ALL: 'en_US.UTF-8' },
    timeout: 200_000,
  })
  return { status: result.status, stdout: result.stdout ?? '', stderr: result.stderr ?? '' }
}

export function countOccurrences(haystack: string, needle: string): number {
  return haystack.split(needle).length - 1
}
