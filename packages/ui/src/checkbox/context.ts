import type { ComputedRef, InjectionKey } from 'vue'
import type { FitSize } from '@fit-internal/theme'
import type { FitCheckboxValue } from './types'

/** CheckboxGroup 注入上下文。 */
export interface FitCheckboxGroupContext {
  /** 当前选中值数组。 */
  model: ComputedRef<FitCheckboxValue[]>
  size: ComputedRef<FitSize | undefined>
  /** 未设置时为 undefined，由子复选框继续向 FormItem 回退。 */
  disabled: ComputedRef<boolean | undefined>
  /** 切换某标识值的选中态（组内实施 min/max 截断并发出事件）。 */
  toggle: (value: FitCheckboxValue) => void
}

export const CHECKBOX_GROUP_CONTEXT_KEY: InjectionKey<FitCheckboxGroupContext> =
  Symbol('fit-checkbox-group')
