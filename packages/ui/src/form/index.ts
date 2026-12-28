/**
 * FitForm / FitFormItem — 表单与表单项。
 * 类型安全上下文、同步/异步校验（防过期）、快照重置与可访问错误提示。
 */
import './style/index.css'

export { default as FitForm } from './form.vue'
export { default as FitFormItem } from './form-item.vue'
export { validateRule } from './validate'
export {
  FORM_CONTEXT_KEY,
  FORM_ITEM_CONTEXT_KEY,
  type FitFormContext,
  type FitFormItemContext,
  type FitFormField,
} from './context'
export type {
  FitFormProps,
  FitFormItemProps,
  FitFormRule,
  FitFormRuleContext,
  FitFormRuleSource,
  FitFormRuleTrigger,
  FitFormRuleType,
  FitFormStatus,
} from './types'
