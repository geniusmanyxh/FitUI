// E01 Playwright 安装脚本单测：冻结版本 1.66.1 校验、浏览器参数解析、
// 安装命令带 --with-deps（系统依赖），CLI --check / --dry-run 可本地执行。
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  FROZEN_PLAYWRIGHT_VERSION,
  PLAYWRIGHT_BROWSERS,
  buildInstallArgs,
  parseBrowserArg,
  readCatalogPlaywrightVersion,
  resolveInstalledPlaywrightVersion,
  verifyFrozenVersion,
} from '../../../scripts/ci-playwright.mjs'
import { runCli, v2Root } from '../../package/helpers'

const tempDirs: string[] = []

function tempDir(): string {
  const dir = mkdtempSync(resolve(tmpdir(), 'fitui-e01-playwright-'))
  tempDirs.push(dir)
  return dir
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
  }
})

describe('ci-playwright 冻结版本与安装参数', () => {
  it('冻结版本为 1.66.1，catalog 与已安装版本一致', () => {
    expect(FROZEN_PLAYWRIGHT_VERSION).toBe('1.66.1')
    expect(PLAYWRIGHT_BROWSERS).toEqual(['chromium', 'firefox', 'webkit'])
    expect(readCatalogPlaywrightVersion(v2Root)).toBe('1.66.1')
    expect(resolveInstalledPlaywrightVersion(v2Root)).toBe('1.66.1')
    const check = verifyFrozenVersion(v2Root)
    expect(check.ok).toBe(true)
    expect(check.errors).toEqual([])
  })

  it('缺失 catalog/安装版本时校验失败并给出错误（不抛未捕获异常）', () => {
    const check = verifyFrozenVersion(tempDir())
    expect(check.ok).toBe(false)
    expect(check.errors.length).toBeGreaterThan(0)
  })

  it('浏览器参数解析：all / 单个 / 逗号分隔 / 非法值', () => {
    expect(parseBrowserArg('all')).toEqual(['chromium', 'firefox', 'webkit'])
    expect(parseBrowserArg('chromium')).toEqual(['chromium'])
    expect(parseBrowserArg('chromium,webkit')).toEqual(['chromium', 'webkit'])
    expect(parseBrowserArg('chromium,chromium')).toEqual(['chromium'])
    expect(() => parseBrowserArg('safari')).toThrow(/未知浏览器/)
    expect(() => parseBrowserArg('')).toThrow()
  })

  it('安装命令使用冻结版本 Playwright 并带 --with-deps', () => {
    expect(buildInstallArgs({ browsers: ['chromium'], withDeps: true })).toEqual([
      '--filter',
      '@fit-internal/testing',
      'exec',
      'playwright',
      'install',
      '--with-deps',
      'chromium',
    ])
    expect(
      buildInstallArgs({ browsers: ['chromium', 'firefox', 'webkit'], withDeps: false }),
    ).toEqual([
      '--filter',
      '@fit-internal/testing',
      'exec',
      'playwright',
      'install',
      'chromium',
      'firefox',
      'webkit',
    ])
  })

  it('CLI --check 与 --dry-run 可本地执行且不下载浏览器', () => {
    const check = runCli('scripts/ci-playwright.mjs', ['--check'])
    expect(check.status).toBe(0)
    expect(check.stdout).toContain('1.66.1')
    const dry = runCli('scripts/ci-playwright.mjs', ['--dry-run', '--browsers=all', '--with-deps'])
    expect(dry.status).toBe(0)
    expect(dry.stdout).toContain('playwright install --with-deps chromium firefox webkit')
    const bad = runCli('scripts/ci-playwright.mjs', ['--dry-run', '--browsers=safari'])
    expect(bad.status).toBe(1)
    expect(bad.stderr).toContain('未知浏览器')
  })
})
