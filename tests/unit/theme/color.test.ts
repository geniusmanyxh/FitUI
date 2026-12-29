import { describe, expect, it } from 'vitest'
import {
  contrastRatio,
  derivePrimaryPalette,
  normalizeHex,
} from '../../../packages/theme/src/index'

describe('theme：自定义品牌色派生 hover/active/on-primary', () => {
  it('normalizeHex 支持缩写/大小写并归一为小写 6 位', () => {
    expect(normalizeHex('#ABC')).toBe('#aabbcc')
    expect(normalizeHex('#0F766E')).toBe('#0f766e')
    expect(normalizeHex('0f766e')).toBe('#0f766e')
  })

  it('normalizeHex 非法输入抛错', () => {
    expect(() => normalizeHex('teal')).toThrow()
    expect(() => normalizeHex('#12345')).toThrow()
    expect(() => normalizeHex('#gggggg')).toThrow()
  })

  it('contrastRatio：黑白 21:1，spec 已知组合 5.47 / 8.70', () => {
    expect(contrastRatio('#ffffff', '#000000')).toBeCloseTo(21, 1)
    expect(contrastRatio('#0f766e', '#ffffff')).toBeCloseTo(5.47, 1)
    expect(contrastRatio('#2dd4bf', '#102421')).toBeCloseTo(8.7, 1)
  })

  it('light 默认主色派生结果与 spec 完全一致', () => {
    expect(derivePrimaryPalette('#0F766E', 'light')).toEqual({
      primary: '#0f766e',
      hover: '#115e59',
      active: '#134e4a',
      onPrimary: '#ffffff',
    })
  })

  it('dark 默认主色派生结果与 spec 完全一致', () => {
    expect(derivePrimaryPalette('#2DD4BF', 'dark')).toEqual({
      primary: '#2dd4bf',
      hover: '#5eead4',
      active: '#14b8a6',
      onPrimary: '#102421',
    })
  })

  it('light 自定义色：hover/active 逐级加深，on-primary 满足对比度', () => {
    const p = derivePrimaryPalette('#3B82F6', 'light')
    expect(p.primary).toBe('#3b82f6')
    const base = contrastRatio(p.primary, '#ffffff')
    expect(contrastRatio(p.hover, '#ffffff')).toBeGreaterThan(base)
    expect(contrastRatio(p.active, '#ffffff')).toBeGreaterThan(contrastRatio(p.hover, '#ffffff'))
    expect(contrastRatio(p.primary, p.onPrimary)).toBeGreaterThanOrEqual(4.5)
  })

  it('dark 自定义色：hover 提亮、active 压深，on-primary 满足对比度', () => {
    const p = derivePrimaryPalette('#3B82F6', 'dark')
    const lum = (hex: string) => contrastRatio(hex, '#000000')
    expect(lum(p.hover)).toBeGreaterThan(lum(p.primary))
    expect(lum(p.active)).toBeLessThan(lum(p.primary))
    expect(contrastRatio(p.primary, p.onPrimary)).toBeGreaterThanOrEqual(4.5)
  })

  it('极亮/极暗自定义色派生不越界且仍可用', () => {
    const light = derivePrimaryPalette('#ffffff', 'light')
    expect(light.hover).toMatch(/^#[0-9a-f]{6}$/)
    expect(light.onPrimary).toBe('#102421')
    const dark = derivePrimaryPalette('#000000', 'dark')
    expect(dark.hover).toMatch(/^#[0-9a-f]{6}$/)
    expect(dark.onPrimary).toBe('#ffffff')
  })
})

describe('derivePrimaryPalette HSL 分支补充（E02）', () => {
  it('红/绿/蓝主色与 g<b 环绕均派生合法 hex', () => {
    for (const color of ['#ff0000', '#ff0080', '#00ff00', '#0000ff']) {
      const light = derivePrimaryPalette(color, 'light')
      const dark = derivePrimaryPalette(color, 'dark')
      for (const value of [light.hover, light.active, dark.hover, dark.active]) {
        expect(value).toMatch(/^#[0-9a-f]{6}$/)
      }
      expect(contrastRatio(light.primary, light.onPrimary)).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('中间亮度品牌色两候选均不足 4.5:1 时退回纯黑前景', () => {
    const p = derivePrimaryPalette('#777777', 'light')
    expect(p.onPrimary).toBe('#000000')
    expect(contrastRatio(p.primary, p.onPrimary)).toBeGreaterThanOrEqual(4.5)
  })
})
