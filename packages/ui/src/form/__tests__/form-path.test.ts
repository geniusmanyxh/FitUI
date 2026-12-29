import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  canonicalFormPath,
  getFormPath,
  getFormPathSegments,
  parseFormPath,
  resetFormPathWarningCache,
  setFormPath,
} from '../path'

afterEach(() => {
  resetFormPathWarningCache()
  vi.restoreAllMocks()
})

describe('parseFormPath：嵌套与数组路径归一化', () => {
  it('点路径与数组下标（点/方括号）归一化为路径段', () => {
    expect(parseFormPath('user.address.city')).toEqual(['user', 'address', 'city'])
    expect(parseFormPath('items.0.name')).toEqual(['items', '0', 'name'])
    expect(parseFormPath('items[0].name')).toEqual(['items', '0', 'name'])
    expect(parseFormPath('matrix[0][1].value')).toEqual(['matrix', '0', '1', 'value'])
    expect(parseFormPath('tags[0]')).toEqual(['tags', '0'])
    expect(parseFormPath('plain')).toEqual(['plain'])
  })

  it('canonicalFormPath 输出点分规范形式', () => {
    expect(canonicalFormPath('items[0].name')).toBe('items.0.name')
    expect(canonicalFormPath('items.0.name')).toBe('items.0.name')
    expect(canonicalFormPath('matrix[0][1].value')).toBe('matrix.0.1.value')
    expect(canonicalFormPath('__proto__.x')).toBeNull()
  })

  it('空路径与畸形路径返回 null 并开发期告警', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(parseFormPath('')).toBeNull()
    expect(warn).not.toHaveBeenCalled()
    for (const bad of ['a..b', '.a', 'a.', 'items[]', 'items[abc]', 'items[0', 'items0]']) {
      expect(parseFormPath(bad), bad).toBeNull()
    }
    expect(warn).toHaveBeenCalled()
  })
})

describe('parseFormPath：禁止原型相关路径段', () => {
  it('__proto__ / constructor / prototype 段一律拒绝并告警', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    for (const bad of [
      '__proto__',
      '__proto__.polluted',
      'user.__proto__.polluted',
      'constructor',
      'constructor.prototype.polluted',
      'user.prototype.x',
      'a.b.__proto__',
    ]) {
      expect(parseFormPath(bad), bad).toBeNull()
    }
    expect(warn).toHaveBeenCalled()
    expect(String(warn.mock.calls[0]?.[0])).toContain('__proto__')
  })

  it('同一非法路径告警去重，reset 后可再次告警', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(parseFormPath('__proto__.x')).toBeNull()
    expect(parseFormPath('__proto__.x')).toBeNull()
    expect(warn).toHaveBeenCalledTimes(1)
    resetFormPathWarningCache()
    expect(parseFormPath('__proto__.x')).toBeNull()
    expect(warn).toHaveBeenCalledTimes(2)
  })
})

describe('getFormPath / setFormPath：读写经路径解析', () => {
  it('读取嵌套对象与数组下标（点/方括号）', () => {
    const model = {
      user: { address: { city: 'Beijing', zip: '100000' } },
      items: [{ name: 'A' }, { name: 'B' }],
    }
    expect(getFormPath(model, 'user.address.city')).toBe('Beijing')
    expect(getFormPath(model, 'items.0.name')).toBe('A')
    expect(getFormPath(model, 'items[1].name')).toBe('B')
    expect(getFormPath(model, 'items.2.name')).toBeUndefined()
    expect(getFormPath(model, 'user.missing.city')).toBeUndefined()
    expect(getFormPath(undefined, 'user.address.city')).toBeUndefined()
  })

  it('仅读取自有属性，不读取原型链属性', () => {
    const inherited = Object.create({ inherited: 'secret' }) as Record<string, unknown>
    inherited.own = 'ok'
    expect(getFormPath({ obj: inherited }, 'obj.inherited')).toBeUndefined()
    expect(getFormPath({ obj: inherited }, 'obj.own')).toBe('ok')
  })

  it('写入嵌套路径：缺失中间对象/数组自动创建', () => {
    const model: Record<string, unknown> = {}
    expect(setFormPath(model, 'user.address.city', 'Shanghai')).toBe(true)
    expect(model).toEqual({ user: { address: { city: 'Shanghai' } } })
    expect(setFormPath(model, 'items.0.name', 'A')).toBe(true)
    expect(model.items).toEqual([{ name: 'A' }])
    expect(setFormPath(model, 'items[1].name', 'B')).toBe(true)
    expect(model.items).toEqual([{ name: 'A' }, { name: 'B' }])
    expect(getFormPath(model, 'items[1].name')).toBe('B')
  })

  it('写入覆盖原始中间值；不可写对象安全返回 false', () => {
    const model: Record<string, unknown> = { user: 'primitive' }
    expect(setFormPath(model, 'user.name', '张三')).toBe(true)
    expect(model.user).toEqual({ name: '张三' })
    const frozen = Object.freeze({ a: 1 }) as Record<string, unknown>
    expect(setFormPath(frozen, 'a', 2)).toBe(false)
    expect(frozen.a).toBe(1)
  })

  it('非法路径不读不写且不污染原型', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const model: Record<string, unknown> = { safe: 1 }
    expect(getFormPath(model, '__proto__.polluted')).toBeUndefined()
    expect(setFormPath(model, '__proto__.polluted', 'x')).toBe(false)
    expect(setFormPath(model, 'constructor.prototype.polluted', 'x')).toBe(false)
    expect(({} as Record<string, unknown>).polluted).toBeUndefined()
    expect(model).toEqual({ safe: 1 })
    expect(warn).toHaveBeenCalled()
  })
})

describe('getFormPathSegments：复用已解析路径段', () => {
  it('按预解析路径段读取嵌套值与数组下标', () => {
    const model = {
      user: { address: { city: 'Beijing' } },
      items: [{ name: 'A' }, { name: 'B' }],
    }
    expect(getFormPathSegments(model, ['user', 'address', 'city'])).toBe('Beijing')
    expect(getFormPathSegments(model, ['items', '1', 'name'])).toBe('B')
  })

  it('空路径段/非法路径/非对象中间值返回 undefined 且不读继承属性', () => {
    const inherited = Object.create({ inherited: 'secret' }) as Record<string, unknown>
    inherited.own = 'ok'
    const model = { obj: inherited, primitive: 1 }
    expect(getFormPathSegments(model, null)).toBeUndefined()
    expect(getFormPathSegments(undefined, ['obj'])).toBeUndefined()
    expect(getFormPathSegments(model, ['obj', 'inherited'])).toBeUndefined()
    expect(getFormPathSegments(model, ['obj', 'own'])).toBe('ok')
    expect(getFormPathSegments(model, ['primitive', 'x'])).toBeUndefined()
    expect(getFormPathSegments(model, ['toString'])).toBeUndefined()
  })
})
