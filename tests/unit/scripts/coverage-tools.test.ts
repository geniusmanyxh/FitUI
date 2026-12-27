// E02 公共工具覆盖率检查脚本单测：lcov 解析、路径归一化、阈值判定、CLI 退出码，
// 以及 vitest 覆盖率阈值与 exclude 未扩大、package.json 覆盖率脚本接线。
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  DEFAULT_INCLUDE_PREFIX,
  DEFAULT_THRESHOLD,
  TARGET_THRESHOLD,
  computeToolsCoverage,
  evaluateToolsCoverage,
  formatToolsCoverageReport,
  main,
  normalizeLcovPath,
  parseLcov,
} from '../../../scripts/coverage-tools.mjs'
import { runCli, v2Root } from '../../package/helpers'

const tempDirs: string[] = []

function tempDir(): string {
  const dir = mkdtempSync(resolve(tmpdir(), 'fitui-e02-coverage-'))
  tempDirs.push(dir)
  return dir
}

function lcovRecord(file: string, lf: number, lh: number): string {
  return ['TN:', `SF:${file}`, `LF:${lf}`, `LH:${lh}`, 'end_of_record'].join('\n')
}

function writeLcov(content: string): string {
  const file = resolve(tempDir(), 'lcov.info')
  writeFileSync(file, content, 'utf-8')
  return file
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
  }
})

describe('coverage-tools：lcov 解析与公共工具口径', () => {
  it('normalizeLcovPath 将 Windows 反斜杠归一为正斜杠并去掉前导 ./', () => {
    expect(normalizeLcovPath('packages\\shared\\src\\demo-protocol.ts')).toBe(
      'packages/shared/src/demo-protocol.ts',
    )
    expect(normalizeLcovPath('./packages/shared/src/index.ts')).toBe('packages/shared/src/index.ts')
    expect(normalizeLcovPath('packages/shared/src/demo-protocol.ts')).toBe(
      'packages/shared/src/demo-protocol.ts',
    )
  })

  it('parseLcov 解析多记录、CRLF 与缺失结尾 end_of_record 的容错', () => {
    const text = [
      'TN:',
      'SF:packages\\shared\\src\\demo-protocol.ts',
      'FNF:1',
      'FNH:1',
      'BRF:6',
      'BRH:4',
      'LF:13',
      'LH:10',
      'end_of_record',
      'TN:',
      'SF:packages/ui/src/button/button.vue',
      'LF:31',
      'LH:31',
      'end_of_record',
      'TN:',
      'SF:packages/shared/src/tail.ts',
      'LF:2',
      'LH:2',
    ].join('\r\n')
    const records = parseLcov(text)
    expect(records).toHaveLength(3)
    expect(records[0]).toEqual({
      file: 'packages/shared/src/demo-protocol.ts',
      linesFound: 13,
      linesHit: 10,
      branchesFound: 6,
      branchesHit: 4,
      functionsFound: 1,
      functionsHit: 1,
    })
    expect(records[1]?.file).toBe('packages/ui/src/button/button.vue')
    expect(records[2]?.file).toBe('packages/shared/src/tail.ts')
    expect(records[2]?.linesHit).toBe(2)
  })

  it('computeToolsCoverage 仅统计 packages/shared/src/** 且忽略无可执行行文件', () => {
    const records = parseLcov(
      [
        lcovRecord('packages\\shared\\src\\demo-protocol.ts', 13, 10),
        lcovRecord('packages/shared/src/index.ts', 0, 0),
        lcovRecord('packages/ui/src/button/button.vue', 31, 31),
        lcovRecord('internal/testing/src/events.ts', 26, 25),
      ].join('\n'),
    )
    const result = computeToolsCoverage(records)
    expect(result.files.map((file) => file.file)).toEqual(['packages/shared/src/demo-protocol.ts'])
    expect(result.linesFound).toBe(13)
    expect(result.linesHit).toBe(10)
    expect(result.percent).toBeCloseTo((10 / 13) * 100, 5)
    expect(DEFAULT_INCLUDE_PREFIX).toBe('packages/shared/src/')
  })

  it('evaluateToolsCoverage：达到阈值通过，低于阈值或无匹配文件失败', () => {
    const passing = parseLcov(lcovRecord('packages/shared/src/demo-protocol.ts', 100, 95))
    const pass = evaluateToolsCoverage(passing)
    expect(pass.ok).toBe(true)
    expect(pass.threshold).toBe(DEFAULT_THRESHOLD)
    expect(DEFAULT_THRESHOLD).toBe(95)
    expect(TARGET_THRESHOLD).toBe(98)

    const failing = parseLcov(lcovRecord('packages/shared/src/demo-protocol.ts', 13, 10))
    const fail = evaluateToolsCoverage(failing)
    expect(fail.ok).toBe(false)
    expect(fail.percent).toBeCloseTo((10 / 13) * 100, 5)

    const empty = evaluateToolsCoverage(parseLcov(lcovRecord('packages/ui/src/a.ts', 10, 10)))
    expect(empty.ok).toBe(false)
    expect(empty.percent).toBe(0)

    const custom = evaluateToolsCoverage(failing, { threshold: 70 })
    expect(custom.ok).toBe(true)
  })

  it('formatToolsCoverageReport 输出逐文件、合计、阈值与结果', () => {
    const result = evaluateToolsCoverage(
      parseLcov(lcovRecord('packages/shared/src/demo-protocol.ts', 13, 13)),
    )
    const report = formatToolsCoverageReport(result)
    expect(report).toContain('packages/shared/src/demo-protocol.ts: 13/13 (100.00%)')
    expect(report).toContain('合计: 13/13 (100.00%)')
    expect(report).toContain('阈值: 95%')
    expect(report).toContain('结果: PASS')
  })
})

describe('coverage-tools CLI', () => {
  it('达到阈值退出 0 并输出报告；低于阈值退出 1', () => {
    const passFile = writeLcov(lcovRecord('packages\\shared\\src\\demo-protocol.ts', 13, 13))
    const pass = runCli('scripts/coverage-tools.mjs', [`--lcov=${passFile}`])
    expect(pass.status, pass.stderr).toBe(0)
    expect(pass.stdout).toContain('公共工具行覆盖率')
    expect(pass.stdout).toContain('100.00%')
    expect(pass.stdout).toContain('PASS')

    const failFile = writeLcov(lcovRecord('packages/shared/src/demo-protocol.ts', 13, 10))
    const fail = runCli('scripts/coverage-tools.mjs', [`--lcov=${failFile}`])
    expect(fail.status).toBe(1)
    expect(fail.stdout).toContain('FAIL')
    expect(fail.stderr).toContain('低于阈值 95%')
  })

  it('自定义阈值与 include 前缀生效；无匹配记录退出 1', () => {
    const file = writeLcov(lcovRecord('packages/shared/src/demo-protocol.ts', 13, 10))
    const relaxed = runCli('scripts/coverage-tools.mjs', [`--lcov=${file}`, '--threshold=70'])
    expect(relaxed.status, relaxed.stderr).toBe(0)
    expect(relaxed.stdout).toContain('阈值: 70%')

    const none = runCli('scripts/coverage-tools.mjs', [
      `--lcov=${file}`,
      '--include=packages/other/',
    ])
    expect(none.status).toBe(1)
    expect(none.stderr).toContain('未找到匹配 packages/other/')
  })

  it('lcov 缺失、非法阈值、未知参数与 --help 的退出码', () => {
    const missing = runCli('scripts/coverage-tools.mjs', ['--lcov=coverage/not-exists.info'])
    expect(missing.status).toBe(1)
    expect(missing.stderr).toContain('未找到 lcov 文件')

    const badThreshold = runCli('scripts/coverage-tools.mjs', ['--threshold=abc'])
    expect(badThreshold.status).toBe(1)
    expect(badThreshold.stderr).toContain('非法阈值')

    const zeroThreshold = runCli('scripts/coverage-tools.mjs', ['--threshold=0'])
    expect(zeroThreshold.status).toBe(1)

    const unknown = runCli('scripts/coverage-tools.mjs', ['--nope'])
    expect(unknown.status).toBe(1)
    expect(unknown.stderr).toContain('未知参数')

    const help = runCli('scripts/coverage-tools.mjs', ['--help'])
    expect(help.status).toBe(0)
    expect(help.stdout).toContain('packages/shared/src/')
  })

  it('main 可注入 root 与 logger（不依赖进程退出）', () => {
    const dir = tempDir()
    writeFileSync(
      resolve(dir, 'lcov.info'),
      lcovRecord('packages/shared/src/demo-protocol.ts', 4, 4),
    )
    const logs: string[] = []
    const errors: string[] = []
    const code = main(['--lcov=lcov.info'], {
      root: dir,
      logger: {
        log: (...args) => logs.push(String(args[0])),
        error: (...args) => errors.push(String(args[0])),
      },
    })
    expect(code).toBe(0)
    expect(logs.join('\n')).toContain('100.00%')
    expect(errors).toEqual([])
  })
})

describe('覆盖率配置与脚本接线', () => {
  it('vitest.config.ts 固化目标阈值且未扩大 exclude 范围', () => {
    const config = readFileSync(resolve(v2Root, 'vitest.config.ts'), 'utf-8')
    const thresholds = /thresholds:\s*\{([\s\S]*?)\}/.exec(config)?.[1] ?? ''
    expect(thresholds).toMatch(/statements:\s*95\b/)
    expect(thresholds).toMatch(/lines:\s*95\b/)
    expect(thresholds).toMatch(/functions:\s*97\b/)
    expect(thresholds).toMatch(/branches:\s*90\b/)

    const excludeBlock = /exclude:\s*\[([\s\S]*?)\]/.exec(config)?.[1] ?? ''
    const entries = [...excludeBlock.matchAll(/'([^']+)'/g)].map((match) => match[1])
    expect(entries).toEqual([
      '**/__tests__/**',
      '**/examples/**',
      '**/*.d.ts',
      '**/types.ts',
      '**/component.meta.ts',
      'packages/*/src/index.ts',
      'internal/testing/src/playwright/**',
    ])
    expect(config).toContain("include: ['packages/*/src/**', 'internal/testing/src/**']")
  })

  it('package.json 覆盖率脚本接入公共工具检查且未改依赖', () => {
    const pkg = JSON.parse(readFileSync(resolve(v2Root, 'package.json'), 'utf-8')) as {
      scripts: Record<string, string>
    }
    expect(pkg.scripts['test:coverage']).toBe(
      'vitest run --coverage && node scripts/coverage-tools.mjs',
    )
    expect(pkg.scripts['test:coverage:tools']).toBe('node scripts/coverage-tools.mjs')
  })
})
