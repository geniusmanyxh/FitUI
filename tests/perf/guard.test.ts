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

  it('guardMetric=min 使用最小样本而非中位数，缺失最小样本显式记为违规', () => {
    const minBaseline: PerfBaseline = {
      threshold: 0.25,
      guardMetric: 'min',
      scenarios: {
        a: { minMs: 50, medianMs: 100 },
        b: { minMs: 20, medianMs: 40, guardMetric: 'median' },
      },
    }
    const latest: PerfRunOutput = {
      kind: 'v2-vapor-scenarios',
      results: [
        { scenario: 'a', minMs: 50, medianMs: 200 },
        { scenario: 'b', minMs: 80, medianMs: 40 },
      ],
    }
    const result = evaluateRegression(minBaseline, latest, ['a', 'b'])
    expect(result.violations).toEqual([])
    const regressed: PerfRunOutput = {
      kind: 'v2-vapor-scenarios',
      results: [
        { scenario: 'a', minMs: 100, medianMs: 100 },
        { scenario: 'b', minMs: 80, medianMs: 60 },
      ],
    }
    const violations = evaluateRegression(minBaseline, regressed, ['a', 'b']).violations
    expect(violations).toHaveLength(2)
    expect(violations[0]).toContain('a: 最小样本 100ms 对基线 50ms')
    expect(violations[1]).toContain('b: 中位数 60ms 对基线 40ms')
    const missing: PerfRunOutput = {
      kind: 'v2-vapor-scenarios',
      results: [
        { scenario: 'a', medianMs: 100 },
        { scenario: 'b', minMs: 80, medianMs: 40 },
      ],
    }
    expect(evaluateRegression(minBaseline, missing, ['a', 'b']).violations).toEqual([
      'a: 基线或结果缺少最小样本指标',
    ])
  })

  it('guardMetric=best3 使用 best-of-3 中位数，缺失 best3 指标显式记为违规', () => {
    const best3Baseline: PerfBaseline = {
      threshold: 0.25,
      guardMetric: 'best3',
      scenarios: {
        a: {
          best3Ms: 100,
          medianMs: 200,
          normalizedBest3: 1,
          normalizedMedian: 2,
        },
      },
    }
    const latest: PerfRunOutput = {
      kind: 'v2-vapor-scenarios',
      results: [
        {
          scenario: 'a',
          best3Ms: 110,
          medianMs: 300,
          normalizedBest3: 1.1,
          normalizedMedian: 3,
        },
      ],
    }
    const result = evaluateRegression(best3Baseline, latest, ['a'], { normalize: true })
    expect(result.normalization).toBe('local')
    expect(result.violations).toEqual([])
    const regressed: PerfRunOutput = {
      kind: 'v2-vapor-scenarios',
      results: [
        {
          scenario: 'a',
          best3Ms: 200,
          medianMs: 300,
          normalizedBest3: 2,
          normalizedMedian: 3,
        },
      ],
    }
    const violations = evaluateRegression(best3Baseline, regressed, ['a'], {
      normalize: true,
    }).violations
    expect(violations).toHaveLength(1)
    expect(violations[0]).toContain('a: best-of-3 中位数 原始 200ms 对基线 100ms')
    const missing: PerfRunOutput = {
      kind: 'v2-vapor-scenarios',
      results: [{ scenario: 'a', medianMs: 200 }],
    }
    expect(
      evaluateRegression(best3Baseline, missing, ['a'], { normalize: true }).violations,
    ).toEqual(['a: 基线或结果缺少best-of-3 中位数指标'])
  })

  it('局部对照归一化：整机 5 倍慢但归一化值稳定时不判违规', () => {
    const localBaseline: PerfBaseline = {
      threshold: 0.25,
      guardMetric: 'min',
      scenarios: {
        a: {
          minMs: 100,
          medianMs: 200,
          normalizedMin: 1,
          normalizedMedian: 2,
          controlMedianMs: 2.5,
        },
        b: {
          minMs: 50,
          medianMs: 100,
          normalizedMin: 0.5,
          normalizedMedian: 1,
          controlMedianMs: 2.5,
        },
      },
    }
    const latest: PerfRunOutput = {
      kind: 'v2-vapor-scenarios',
      results: [
        {
          scenario: 'a',
          minMs: 520,
          medianMs: 1040,
          normalizedMin: 1.04,
          normalizedMedian: 2.08,
          controlMedianMs: 12.5,
        },
        {
          scenario: 'b',
          minMs: 255,
          medianMs: 510,
          normalizedMin: 0.51,
          normalizedMedian: 1.02,
          controlMedianMs: 12.5,
        },
      ],
    }
    const result = evaluateRegression(localBaseline, latest, ['a', 'b'], { normalize: true })
    expect(result.normalization).toBe('local')
    expect(result.loadFactor).toBe(5.2)
    expect(result.violations).toEqual([])
  })

  it('局部对照归一化：单场景回归仍被检出并报告对照因子', () => {
    const localBaseline: PerfBaseline = {
      threshold: 0.25,
      guardMetric: 'min',
      scenarios: {
        a: {
          minMs: 100,
          medianMs: 200,
          normalizedMin: 1,
          normalizedMedian: 2,
          controlMedianMs: 2.5,
        },
        b: {
          minMs: 50,
          medianMs: 100,
          normalizedMin: 0.5,
          normalizedMedian: 1,
          controlMedianMs: 2.5,
        },
      },
    }
    const latest: PerfRunOutput = {
      kind: 'v2-vapor-scenarios',
      results: [
        {
          scenario: 'a',
          minMs: 1000,
          medianMs: 2000,
          normalizedMin: 2,
          normalizedMedian: 4,
          controlMedianMs: 12.5,
        },
        {
          scenario: 'b',
          minMs: 255,
          medianMs: 510,
          normalizedMin: 0.51,
          normalizedMedian: 1.02,
          controlMedianMs: 12.5,
        },
      ],
    }
    const result = evaluateRegression(localBaseline, latest, ['a', 'b'], { normalize: true })
    expect(result.normalization).toBe('local')
    expect(result.violations).toHaveLength(1)
    expect(result.violations[0]).toContain('a: 最小样本 原始 1000ms 对基线 100ms')
    expect(result.violations[0]).toContain('局部对照归一化 2 对基线 1 退化 100.0%')
    expect(result.violations[0]).toContain('对照因子 5.00')
  })

  it('局部对照归一化：基线有归一化指标但结果缺失时显式记为违规', () => {
    const localBaseline: PerfBaseline = {
      threshold: 0.25,
      guardMetric: 'min',
      scenarios: {
        a: { minMs: 100, medianMs: 200, normalizedMin: 1, normalizedMedian: 2 },
      },
    }
    const latest: PerfRunOutput = {
      kind: 'v2-vapor-scenarios',
      results: [{ scenario: 'a', minMs: 100, medianMs: 200 }],
    }
    expect(
      evaluateRegression(localBaseline, latest, ['a'], { normalize: true }).violations,
    ).toEqual(['a: 结果缺少局部对照归一化指标'])
  })

  it('局部对照归一化：微基准原始增量未超过 minDeltaMs 时不判违规', () => {
    const localBaseline: PerfBaseline = {
      threshold: 0.25,
      guardMetric: 'min',
      scenarios: {
        micro: {
          minMs: 0.6,
          medianMs: 0.7,
          normalizedMin: 0.24,
          normalizedMedian: 0.28,
          minDeltaMs: 0.5,
        },
      },
    }
    const latest: PerfRunOutput = {
      kind: 'v2-vapor-scenarios',
      results: [
        {
          scenario: 'micro',
          minMs: 0.9,
          medianMs: 1,
          normalizedMin: 0.36,
          normalizedMedian: 0.4,
        },
      ],
    }
    expect(
      evaluateRegression(localBaseline, latest, ['micro'], { normalize: true }).violations,
    ).toEqual([])
  })

  it('场景级 normalize=false 时保持原始中位数 + minDeltaMs 判定', () => {
    const microBaseline: PerfBaseline = {
      threshold: 0.25,
      guardMetric: 'median',
      scenarios: {
        micro: {
          medianMs: 0.1,
          normalizedMedian: 0,
          normalize: false,
          minDeltaMs: 0.5,
        },
      },
    }
    const noisy: PerfRunOutput = {
      kind: 'v2-vapor-scenarios',
      results: [{ scenario: 'micro', medianMs: 0.2, normalizedMedian: 0.08 }],
    }
    expect(
      evaluateRegression(microBaseline, noisy, ['micro'], { normalize: true }).violations,
    ).toEqual([])
    const regressed: PerfRunOutput = {
      kind: 'v2-vapor-scenarios',
      results: [{ scenario: 'micro', medianMs: 0.7, normalizedMedian: 0.3 }],
    }
    const violations = evaluateRegression(microBaseline, regressed, ['micro'], {
      normalize: true,
    }).violations
    expect(violations).toHaveLength(1)
    expect(violations[0]).toContain('未启用局部对照归一化')
  })

  it('基线未记录局部对照指标时回退全局负载因子归一化', () => {
    const latest = runOutput([
      { scenario: 'a', medianMs: 200 },
      { scenario: 'b', medianMs: 100 },
      { scenario: 'c', medianMs: 40 },
    ])
    const result = evaluateRegression(baseline, latest, ['a', 'b', 'c'], { normalize: true })
    expect(result.normalization).toBe('global')
    expect(result.loadFactor).toBe(2)
    expect(result.violations).toEqual([])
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
