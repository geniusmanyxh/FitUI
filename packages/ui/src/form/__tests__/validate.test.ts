import { describe, expect, it, vi } from 'vitest'
import type { FitFormRule } from '../types'
import { validateRule } from '../validate'

describe('validateRule：required 与空值', () => {
  it('required：undefined/null/空串/空数组视为未填，默认中文文案', async () => {
    for (const empty of [undefined, null, '', []]) {
      expect(await validateRule({ required: true }, empty)).toBe('此字段为必填项')
    }
    expect(await validateRule({ required: true, message: '自定义必填' }, '')).toBe('自定义必填')
  })

  it('required：0 与 false 属于已填', async () => {
    expect(await validateRule({ required: true }, 0)).toBeNull()
    expect(await validateRule({ required: true }, false)).toBeNull()
    expect(await validateRule({ required: true }, ['a'])).toBeNull()
  })

  it('非 required 且空值：跳过其余校验（含 validator）', async () => {
    const validator = vi.fn(() => false)
    const rule: FitFormRule = { min: 5, pattern: /a/, type: 'string', validator }
    expect(await validateRule(rule, '')).toBeNull()
    expect(await validateRule(rule, undefined)).toBeNull()
    expect(validator).not.toHaveBeenCalled()
  })
})

describe('validateRule：内置类型', () => {
  it('string/number/boolean', async () => {
    expect(await validateRule({ type: 'string' }, 'a')).toBeNull()
    expect(await validateRule({ type: 'string' }, 1)).toBe('应为字符串')
    expect(await validateRule({ type: 'number' }, 1.5)).toBeNull()
    expect(await validateRule({ type: 'number' }, Number.NaN)).toBe('应为数字')
    expect(await validateRule({ type: 'number' }, '1')).toBe('应为数字')
    expect(await validateRule({ type: 'boolean' }, false)).toBeNull()
    expect(await validateRule({ type: 'boolean' }, 'true')).toBe('应为布尔值')
  })

  it('integer/float（float 要求非整数的 number）', async () => {
    expect(await validateRule({ type: 'integer' }, 3)).toBeNull()
    expect(await validateRule({ type: 'integer' }, 3.5)).toBe('应为整数')
    expect(await validateRule({ type: 'float' }, 3.5)).toBeNull()
    expect(await validateRule({ type: 'float' }, 3)).toBe('应为小数')
    expect(await validateRule({ type: 'float' }, '3.5')).toBe('应为小数')
  })

  it('array/object（object 排除数组与 null）', async () => {
    expect(await validateRule({ type: 'array' }, [1])).toBeNull()
    expect(await validateRule({ type: 'array' }, {})).toBe('应为数组')
    expect(await validateRule({ type: 'object' }, { a: 1 })).toBeNull()
    expect(await validateRule({ type: 'object' }, [1])).toBe('应为对象')
    // null 属空值：非 required 时跳过类型校验
    expect(await validateRule({ type: 'object' }, null)).toBeNull()
  })

  it('date/url/email/regexp/method', async () => {
    expect(await validateRule({ type: 'date' }, new Date())).toBeNull()
    expect(await validateRule({ type: 'date' }, '2026-01-01')).toBe('应为日期')
    expect(await validateRule({ type: 'url' }, 'https://example.com/a')).toBeNull()
    expect(await validateRule({ type: 'url' }, 'not a url')).toBe('应为合法链接')
    expect(await validateRule({ type: 'email' }, 'a@b.com')).toBeNull()
    expect(await validateRule({ type: 'email' }, 'a@b')).toBe('应为合法邮箱')
    expect(await validateRule({ type: 'regexp' }, /a/)).toBeNull()
    expect(await validateRule({ type: 'regexp' }, 'a')).toBe('应为正则表达式')
    expect(await validateRule({ type: 'method' }, () => {})).toBeNull()
    expect(await validateRule({ type: 'method' }, 1)).toBe('应为函数')
  })

  it('type 失败可被 message 覆盖', async () => {
    expect(await validateRule({ type: 'number', message: '请输入数字' }, 'x')).toBe('请输入数字')
  })
})

describe('validateRule：min/max/len/pattern', () => {
  it('number 型 min/max 为数值比较（修复旧版按字符串长度比较的缺陷）', async () => {
    expect(await validateRule({ type: 'number', min: 18 }, 20)).toBeNull()
    expect(await validateRule({ type: 'number', min: 18 }, 15)).toBe('不能小于 18')
    expect(await validateRule({ type: 'number', max: 60 }, 61)).toBe('不能大于 60')
    expect(await validateRule({ type: 'number', min: 18, max: 60 }, 30)).toBeNull()
    // 无 type 但值为 number 时同样按数值比较
    expect(await validateRule({ min: 18 }, 20)).toBeNull()
  })

  it('string/array 的 min/max 为长度比较', async () => {
    expect(await validateRule({ type: 'string', min: 3 }, 'ab')).toBe('长度不能少于 3')
    expect(await validateRule({ type: 'string', max: 3 }, 'abcd')).toBe('长度不能超过 3')
    expect(await validateRule({ type: 'string', min: 2, max: 4 }, 'abc')).toBeNull()
    expect(await validateRule({ type: 'array', min: 2 }, [1])).toBe('长度不能少于 2')
    expect(await validateRule({ type: 'array', max: 1 }, [1, 2])).toBe('长度不能超过 1')
  })

  it('len 为精确长度', async () => {
    expect(await validateRule({ len: 3 }, 'abc')).toBeNull()
    expect(await validateRule({ len: 3 }, 'ab')).toBe('长度应为 3')
    expect(await validateRule({ type: 'array', len: 2 }, [1, 2])).toBeNull()
  })

  it('非 required 空数组仍校验 min/len 长度约束', async () => {
    expect(await validateRule({ type: 'array', min: 1 }, [])).toBe('长度不能少于 1')
    expect(await validateRule({ type: 'array', len: 2 }, [])).toBe('长度应为 2')
    expect(await validateRule({ type: 'array', max: 1 }, [])).toBeNull()
    expect(await validateRule({ type: 'array', min: 0 }, [])).toBeNull()
  })

  it('pattern 对字符串值匹配', async () => {
    expect(await validateRule({ pattern: /^\d+$/ }, '123')).toBeNull()
    expect(await validateRule({ pattern: /^\d+$/ }, 'a1')).toBe('格式不正确')
    expect(await validateRule({ pattern: /^\d+$/, message: '只能输入数字' }, 'a')).toBe(
      '只能输入数字',
    )
  })
})

describe('validateRule：validator 三形态', () => {
  it('callback 形态：无参通过、字符串/Error 失败', async () => {
    expect(await validateRule({ validator: (_r, _v, cb) => cb() }, 'x')).toBeNull()
    expect(await validateRule({ validator: (_r, _v, cb) => cb('回调错误') }, 'x')).toBe('回调错误')
    expect(await validateRule({ validator: (_r, _v, cb) => cb(new Error('回调异常')) }, 'x')).toBe(
      '回调异常',
    )
  })

  it('返回 boolean：false 失败（message 覆盖默认文案）', async () => {
    expect(await validateRule({ validator: () => true }, 'x')).toBeNull()
    expect(await validateRule({ validator: () => false }, 'x')).toBe('校验未通过')
    expect(await validateRule({ validator: () => false, message: '不合法' }, 'x')).toBe('不合法')
  })

  it('返回 Promise：resolve 通过、resolve(false)/reject 失败', async () => {
    expect(await validateRule({ validator: async () => {} }, 'x')).toBeNull()
    expect(await validateRule({ validator: async () => false }, 'x')).toBe('校验未通过')
    expect(
      await validateRule({ validator: () => Promise.reject(new Error('异步失败')) }, 'x'),
    ).toBe('异步失败')
    expect(await validateRule({ validator: () => Promise.reject('字符串拒绝') }, 'x')).toBe(
      '字符串拒绝',
    )
  })

  it('callback 与 Promise 竞争：先决者生效，后到者忽略', async () => {
    const rule: FitFormRule = {
      validator: (_r, _v, cb) => {
        cb('先到错误')
        return Promise.reject(new Error('后到错误'))
      },
    }
    expect(await validateRule(rule, 'x')).toBe('先到错误')
  })

  it('validator 同步抛错按失败处理', async () => {
    expect(
      await validateRule(
        {
          validator: () => {
            throw new Error('同步异常')
          },
        },
        'x',
      ),
    ).toBe('同步异常')
  })

  it('validator 收到 rule 与当前值', async () => {
    const validator = vi.fn((_r: FitFormRule, _v: unknown, cb: (e?: string | Error) => void) =>
      cb(),
    )
    const rule: FitFormRule = { validator, message: 'm' }
    await validateRule(rule, '当前值')
    expect(validator).toHaveBeenCalledWith(rule, '当前值', expect.any(Function))
  })
})
