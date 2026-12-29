// E01 串行步骤执行器单测：--steps 解析、实际退出码保留、汇总日志、
// 失败即停、跳过原因与 spawn 异常处理。
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  formatSummary,
  parseStepsArg,
  resolveExitCode,
  runSteps,
} from '../../../scripts/lib/step-runner.mjs'

const tempDirs: string[] = []

function tempDir(): string {
  const dir = mkdtempSync(resolve(tmpdir(), 'fitui-e01-runner-'))
  tempDirs.push(dir)
  return dir
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
  }
})

const silentLogger = { log: () => {}, error: () => {} }

describe('step-runner 串行执行器', () => {
  it('parseStepsArg 解析 --steps 并拒绝未知/空值', () => {
    const known = ['lint', 'test:unit', 'build:ui']
    const ok = parseStepsArg(['--steps=lint,test:unit'], known)
    expect(ok.error).toBeNull()
    expect([...(ok.selected ?? [])]).toEqual(['lint', 'test:unit'])
    expect(parseStepsArg([], known).selected).toBeNull()
    expect(parseStepsArg(['--steps=unknown'], known).error).toContain('unknown')
    expect(parseStepsArg(['--steps='], known).error).toContain('(empty)')
  })

  it('resolveExitCode 保留失败步骤的实际退出码', () => {
    expect(resolveExitCode([{ status: 0 }], 1)).toBe(0)
    expect(resolveExitCode([{ status: 2 }], 1)).toBe(2)
    expect(resolveExitCode([{ status: 0 }, { status: 7 }], 2)).toBe(7)
    expect(resolveExitCode([{ status: null }], 1)).toBe(1)
    expect(resolveExitCode([{ status: 0 }], 2)).toBe(1)
  })

  it('formatSummary 输出 PASS/FAIL/SKIP 与实际退出码', () => {
    const summary = formatSummary({
      label: 'verify',
      steps: [
        ['lint', ['lint']],
        ['test:unit', ['test:unit']],
        ['build:ui', ['build:ui']],
      ],
      results: [
        { label: 'lint', args: ['lint'], status: 0, signal: null, durationMs: 12 },
        { label: 'test:unit', args: ['test:unit'], status: 2, signal: null, durationMs: 34 },
      ],
      selected: null,
      skipped: [],
      exitCode: 2,
    })
    expect(summary).toContain('PASS  lint exit=0')
    expect(summary).toContain('FAIL  test:unit exit=2')
    expect(summary).toContain('SKIP  build:ui（未执行）')
    expect(summary).toContain('overall exit=2')
  })

  it('runSteps 串行执行、失败即停、写汇总日志并返回实际退出码', () => {
    const dir = tempDir()
    const summaryFile = resolve(dir, 'summary.log')
    const calls: string[][] = []
    const spawn = (command: string, args: string[]) => {
      calls.push([command, ...args])
      return { status: args[0] === 'test:unit' ? 3 : 0, signal: null }
    }
    const result = runSteps({
      label: 'ci-test',
      steps: [
        ['lint', ['lint']],
        ['test:unit', ['test:unit']],
        ['build:ui', ['build:ui']],
      ],
      root: dir,
      env: { LANG: 'en_US.UTF-8' },
      summaryFile,
      spawn,
      logger: silentLogger,
    })
    expect(calls).toEqual([
      ['pnpm', 'lint'],
      ['pnpm', 'test:unit'],
    ])
    expect(result.ok).toBe(false)
    expect(result.exitCode).toBe(3)
    expect(result.results.map((item) => item.label)).toEqual(['lint', 'test:unit'])
    expect(existsSync(summaryFile)).toBe(true)
    const summary = readFileSync(summaryFile, 'utf-8')
    expect(summary).toContain('PASS  lint exit=0')
    expect(summary).toContain('FAIL  test:unit exit=3')
    expect(summary).toContain('SKIP  build:ui（未执行）')
    expect(summary).toContain('overall exit=3')
  })

  it('默认汇总文件名对 Windows 安全（冒号替换为短横线）', () => {
    const dir = tempDir()
    const result = runSteps({
      label: 'verify:release',
      steps: [['lint', ['lint']]],
      root: dir,
      spawn: () => ({ status: 0, signal: null }),
      logger: silentLogger,
    })
    expect(result.exitCode).toBe(0)
    expect(existsSync(resolve(dir, 'gate-logs/verify-release-summary.log'))).toBe(true)
    expect(existsSync(resolve(dir, 'gate-logs/verify'))).toBe(false)
  })

  it('runSteps 支持 --steps 选择、skipped 原因与 spawn 异常', () => {
    const dir = tempDir()
    const summaryFile = resolve(dir, 'summary.log')
    const result = runSteps({
      label: 'ci-test',
      steps: [
        { label: 'lint', args: ['lint'] },
        { label: 'test:unit', args: ['test:unit'] },
      ],
      root: dir,
      selected: new Set(['lint']),
      skipped: [{ label: 'test:unit', reason: '变更检测：consumer=false' }],
      summaryFile,
      spawn: () => ({ status: 0, signal: null }),
      logger: silentLogger,
    })
    expect(result.exitCode).toBe(0)
    const summary = readFileSync(summaryFile, 'utf-8')
    expect(summary).toContain('PASS  lint exit=0')
    expect(summary).toContain('SKIP  test:unit（变更检测：consumer=false）')
    const failed = runSteps({
      label: 'ci-throw',
      steps: [['lint', ['lint']]],
      root: dir,
      summaryFile: resolve(dir, 'throw.log'),
      spawn: () => {
        throw new Error('spawn 失败')
      },
      logger: silentLogger,
    })
    expect(failed.exitCode).toBe(1)
    expect(failed.results[0]?.error).toContain('spawn 失败')
  })
})
