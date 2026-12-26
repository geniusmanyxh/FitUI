import { describe, expectTypeOf, it } from 'vitest'
import type {
  FitColor,
  FitResolvedTheme,
  FitSize,
  FitThemeMode,
  FitVariant,
} from '../../../packages/theme/src/index'

describe('theme 公开类型联合', () => {
  it('FitThemeMode / FitResolvedTheme 联合成员固定', () => {
    expectTypeOf<FitThemeMode>().toEqualTypeOf<'light' | 'dark' | 'system'>()
    expectTypeOf<FitResolvedTheme>().toEqualTypeOf<'light' | 'dark'>()
  })

  it('FitSize 联合成员固定', () => {
    expectTypeOf<FitSize>().toEqualTypeOf<'sm' | 'md' | 'lg'>()
  })

  it('FitColor 联合成员固定', () => {
    expectTypeOf<FitColor>().toEqualTypeOf<
      'primary' | 'neutral' | 'success' | 'warning' | 'danger' | 'info'
    >()
  })

  it('FitVariant 联合成员固定', () => {
    expectTypeOf<FitVariant>().toEqualTypeOf<'solid' | 'outline' | 'soft' | 'ghost' | 'text'>()
  })
})
