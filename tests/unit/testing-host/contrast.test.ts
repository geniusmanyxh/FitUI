import { describe, expect, it } from 'vitest'
import {
  contrastRatio,
  meetsContrast,
  parseColor,
  relativeLuminance,
} from '../../../internal/testing/src/index'

describe('对比度辅助（WCAG 2.2）', () => {
  it('parseColor 支持 #rgb / #rrggbb / rgb()', () => {
    expect(parseColor('#fff')).toEqual([255, 255, 255])
    expect(parseColor('#102030')).toEqual([16, 32, 48])
    expect(parseColor('rgb(16, 32, 48)')).toEqual([16, 32, 48])
    expect(() => parseColor('not-a-color')).toThrow()
  })

  it('relativeLuminance 边界值', () => {
    expect(relativeLuminance([0, 0, 0])).toBe(0)
    expect(relativeLuminance([255, 255, 255])).toBeCloseTo(1, 5)
  })

  it('contrastRatio 已知比值', () => {
    expect(contrastRatio('#000', '#fff')).toBeCloseTo(21, 2)
    expect(contrastRatio('#fff', '#ffffff')).toBeCloseTo(1, 5)
    expect(contrastRatio('#767676', '#fff')).toBeCloseTo(4.54, 2)
    expect(contrastRatio('#777777', '#fff')).toBeCloseTo(4.48, 2)
  })

  it('meetsContrast 按文本/大号文字/UI 阈值判定', () => {
    expect(meetsContrast('#767676', '#fff')).toBe(true)
    expect(meetsContrast('#777777', '#fff')).toBe(false)
    expect(meetsContrast('#777777', '#fff', 'large')).toBe(true)
    expect(meetsContrast('#777777', '#fff', 'ui')).toBe(true)
    expect(meetsContrast('#999', '#fff', 'large')).toBe(false)
  })
})
