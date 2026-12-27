// M1 场景负载自检：断言辅助函数单测 + 全部基准场景必须调用后置负载断言
// （防止组件静默失效时空转计时）。
import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  assertCondition,
  assertCount,
  assertEqual,
  assertIncludes,
  assertSortedAscending,
} from '../../apps/benchmark/src/scenarios/assertions'
import { v2Root } from '../package/helpers'

const scenariosDir = resolve(v2Root, 'apps/benchmark/src/scenarios')

describe('基准场景负载自检（M1）', () => {
  it('assertEqual / assertCount 失败时抛出含标签与期望值的错误', () => {
    expect(() => assertEqual(1, 1, '相等')).not.toThrow()
    expect(() => assertEqual(1, 2, '相等')).toThrow(/相等 自检失败：实际 1（期望 2）/)
    expect(() => assertCount(3, 4, '数量')).toThrow(/数量 自检失败：实际 3（期望 4）/)
  })

  it('assertCondition / assertIncludes 失败时抛错', () => {
    expect(() => assertCondition(true, '条件')).not.toThrow()
    expect(() => assertCondition(false, '条件')).toThrow(/条件 自检失败/)
    expect(() => assertIncludes('片段1000 结束', '片段1000', '流式')).not.toThrow()
    expect(() => assertIncludes('片段1', '片段1000', '流式')).toThrow(/流式 自检失败/)
    expect(() => assertIncludes(null, '片段1000', '流式')).toThrow(/流式 自检失败/)
  })

  it('assertSortedAscending 校验非递减序列并定位首个逆序项', () => {
    expect(() => assertSortedAscending([1, 2, 2, 5], '排序')).not.toThrow()
    expect(() => assertSortedAscending([1, 3, 2], '排序')).toThrow(
      /排序 自检失败：第 2 项 2 小于前一项 3/,
    )
  })

  it('每个基准场景模块都调用后置负载断言（M1 覆盖守卫）', () => {
    const files = readdirSync(scenariosDir)
      .filter((name) => name.endsWith('.ts'))
      .map((name) => ({ name, source: readFileSync(resolve(scenariosDir, name), 'utf-8') }))
      .filter(({ source }) => /export async function run\w+/.test(source))
    expect(files.length).toBeGreaterThanOrEqual(8)
    const missing = files
      .filter(
        ({ source }) =>
          !/from '\.\.?\/assertions'/.test(source) || !/\bassert[A-Z]\w*\(/.test(source),
      )
      .map(({ name }) => name)
    expect(missing).toEqual([])
  })
})
