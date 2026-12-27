// 性能回归守卫共享逻辑单测：中位数退化判定、逐场景门槛覆盖、缺失基线/结果显式失败。
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { evaluateRegression, readJsonFile, type PerfBaseline, type PerfRunOutput } from './guard'

const tempRoots: string[] = []

function tempRoot(): string {
  const dir = mkdtempSync(resolve(tmpdir(), 'fitui-perf-guard-'))
  tempRoots.push(dir)
  return dir
}

afterEach(() => {
  for (const dir of tempRoots.splice(0)) {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
  }
})

const baseline: PerfBaseline = {
  threshold: 0.1,
  scenarios: {
    a: { medianMs: 100 },
    b: { medianMs: 50 },
    c: { medianMs: 20, threshold: 0.25 },
  },
}

function runOutput(results: Array<{ scenario: string; medianMs: number }>): PerfRunOutput {
  return { kind: 'v2-vapor', results }
}

describe('性能回归守卫共享逻辑', () => {
  it('全部场景中位数在门槛内时无违规', () => {
    const latest = runOutput([
      { scenario: 'a', medianMs: 110 },
      { scenario: 'b', medianMs: 45 },
      { scenario: 'c', medianMs: 25 },
    ])
    const result = evaluateRegression(baseline, latest, ['a', 'b', 'c'])
    expect(result.checked).toBe(3)
    expect(result.violations).toEqual([])
  })

  it('中位数退化超过默认 10% 判违规并给出比例', () => {
    const latest = runOutput([
      { scenario: 'a', medianMs: 111 },
      { scenario: 'b', medianMs: 50 },
      { scenario: 'c', medianMs: 20 },
    ])
    const result = evaluateRegression(baseline, latest, ['a', 'b', 'c'])
    expect(result.violations).toHaveLength(1)
    expect(result.violations[0]).toContain('a:')
    expect(result.violations[0]).toContain('11.0%')
    expect(result.violations[0]).toContain('>10%')
  })

  it('逐场景门槛覆盖默认门槛', () => {
    const within = runOutput([
      { scenario: 'a', medianMs: 100 },
      { scenario: 'b', medianMs: 50 },
      { scenario: 'c', medianMs: 25 },
    ])
    expect(evaluateRegression(baseline, within, ['a', 'b', 'c']).violations).toEqual([])
    const beyond = runOutput([
      { scenario: 'a', medianMs: 100 },
      { scenario: 'b', medianMs: 50 },
      { scenario: 'c', medianMs: 26 },
    ])
    const violations = evaluateRegression(baseline, beyond, ['a', 'b', 'c']).violations
    expect(violations).toHaveLength(1)
    expect(violations[0]).toContain('c:')
    expect(violations[0]).toContain('>25%')
  })

  it('minDeltaMs 绝对下限保护微基准噪声：比例超限但绝对增量未超限不判违规', () => {
    const microBaseline: PerfBaseline = {
      threshold: 0.25,
      scenarios: { micro: { medianMs: 0.8, threshold: 0.5, minDeltaMs: 1 } },
    }
    const noisy = runOutput([{ scenario: 'micro', medianMs: 1.6 }])
    expect(evaluateRegression(microBaseline, noisy, ['micro']).violations).toEqual([])
    const regressed = runOutput([{ scenario: 'micro', medianMs: 2.1 }])
    const violations = evaluateRegression(microBaseline, regressed, ['micro']).violations
    expect(violations).toHaveLength(1)
    expect(violations[0]).toContain('micro:')
  })

  it('基线或结果缺失场景显式记为违规（不静默跳过）', () => {
    const latest = runOutput([{ scenario: 'a', medianMs: 100 }])
    const result = evaluateRegression(baseline, latest, ['a', 'b', 'missing'])
    expect(result.violations).toEqual(['b: 基线或结果缺失', 'missing: 基线或结果缺失'])
  })

  it('相对守卫：整机统一变慢时按负载因子归一化后不判违规', () => {
    const latest = runOutput([
      { scenario: 'a', medianMs: 200 },
      { scenario: 'b', medianMs: 100 },
      { scenario: 'c', medianMs: 40 },
    ])
    const result = evaluateRegression(baseline, latest, ['a', 'b', 'c'], { normalize: true })
    expect(result.loadFactor).toBe(2)
    expect(result.violations).toEqual([])
  })

  it('相对守卫：单场景回归在负载因子归一化后仍被检出', () => {
    const latest = runOutput([
      { scenario: 'a', medianMs: 300 },
      { scenario: 'b', medianMs: 100 },
      { scenario: 'c', medianMs: 40 },
    ])
    const result = evaluateRegression(baseline, latest, ['a', 'b', 'c'], { normalize: true })
    expect(result.loadFactor).toBe(2)
    expect(result.violations).toHaveLength(1)
    expect(result.violations[0]).toContain('a:')
    expect(result.violations[0]).toContain('负载归一化后退化 50.0%')
    expect(result.violations[0]).toContain('负载因子 2.00')
  })

  it('相对守卫：缺失场景仍显式记为违规，微基准绝对下限继续生效', () => {
    const microBaseline: PerfBaseline = {
      threshold: 0.25,
      scenarios: {
        a: { medianMs: 100 },
        b: { medianMs: 50 },
        micro: { medianMs: 0.8, threshold: 0.5, minDeltaMs: 1 },
      },
    }
    const noisy = runOutput([
      { scenario: 'a', medianMs: 100 },
      { scenario: 'b', medianMs: 50 },
      { scenario: 'micro', medianMs: 1.6 },
    ])
    const noisyResult = evaluateRegression(microBaseline, noisy, ['a', 'b', 'micro'], {
      normalize: true,
    })
    expect(noisyResult.loadFactor).toBe(1)
    expect(noisyResult.violations).toEqual([])
    const regressed = runOutput([
      { scenario: 'a', medianMs: 100 },
      { scenario: 'b', medianMs: 50 },
      { scenario: 'micro', medianMs: 2.1 },
    ])
    const violations = evaluateRegression(microBaseline, regressed, ['a', 'b', 'micro'], {
      normalize: true,
    }).violations
    expect(violations).toHaveLength(1)
    expect(violations[0]).toContain('micro:')
    const missing = evaluateRegression(microBaseline, noisy, ['a', 'b', 'micro', 'missing'], {
      normalize: true,
    })
    expect(missing.violations).toContain('missing: 基线或结果缺失')
  })

  it('readJsonFile 缺失时显式抛错并附带提示，存在时解析 JSON', () => {
    const root = tempRoot()
    const missing = resolve(root, 'missing.json')
    expect(() => readJsonFile(missing, '专项性能基线', '请先运行基准')).toThrow(
      /专项性能基线缺失：.*missing\.json.*请先运行基准/,
    )
    const file = resolve(root, 'data.json')
    writeFileSync(file, '{"ok":true}\n', 'utf-8')
    expect(readJsonFile<{ ok: boolean }>(file, '数据')).toEqual({ ok: true })
  })
})
