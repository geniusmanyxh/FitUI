import type { ComputedRef, InjectionKey } from 'vue'
import type { FitColor, FitSize, FitVariant } from '@fit-internal/theme'

/** ButtonGroup 注入上下文：前三项未设置时为 undefined，由子按钮继续向下回退。 */
export interface FitButtonGroupContext {
  size: ComputedRef<FitSize | undefined>
  color: ComputedRef<FitColor | undefined>
  variant: ComputedRef<FitVariant | undefined>
  disabled: ComputedRef<boolean>
}

export const BUTTON_GROUP_CONTEXT_KEY: InjectionKey<FitButtonGroupContext> =
  Symbol('fit-button-group')
