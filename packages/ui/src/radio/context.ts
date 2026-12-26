import type { ComputedRef, InjectionKey } from 'vue'
import type { FitSize } from '@fit-internal/theme'
import type { FitRadioValue } from './types'

/** RadioGroup 注入上下文。 */
export interface FitRadioGroupContext {
  /** 当前选中值。 */
  model: ComputedRef<FitRadioValue | undefined>
  size: ComputedRef<FitSize | undefined>
  /** 未设置时为 undefined，由子单选框继续向 FormItem 回退。 */
  disabled: ComputedRef<boolean | undefined>
  /** 组的唯一原生 name（同名 radio 原生方向键互斥 + roving tabindex）。 */
  name: ComputedRef<string>
  /** 选择某值（已选中时 no-op）。 */
  select: (value: FitRadioValue) => void
}

export const RADIO_GROUP_CONTEXT_KEY: InjectionKey<FitRadioGroupContext> = Symbol('fit-radio-group')

// 模块级计数器：为每个组生成唯一原生 name（同名组才有原生方向键互斥）
let radioGroupSeed = 0

/** 生成模块内唯一的 radio 组 name。 */
export function nextRadioGroupName(): string {
  return `fit-radio-group-${++radioGroupSeed}`
}
