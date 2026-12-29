import type { ComputedRef, InjectionKey } from 'vue'
import type { FitSize } from '@fit-internal/theme'
import type { FitFormRuleSource, FitFormRuleTrigger, FitFormStatus } from './types'

/** 注册到 Form 的字段能力（由 FormItem 提供）。 */
export interface FitFormField {
  /** 字段路径（随 prop 响应式变化）。 */
  prop: string
  /** 校验字段；trigger 缺省时执行全部规则。 */
  validate: (trigger?: FitFormRuleTrigger) => Promise<boolean>
  /** 恢复注册时的初始值并清除校验状态。 */
  resetField: () => void
  /** 仅清除校验状态。 */
  clearValidate: () => void
  /** 当前错误文案（无错误为空串）。 */
  getMessage: () => string
  /** 滚动到本项并聚焦其内部首个可聚焦控件。 */
  scrollToField: () => void
  /** 本项根元素（用于按 DOM 顺序定位首个错误字段）。 */
  getElement: () => HTMLElement | null
}

/** Form 注入上下文（类型安全 Symbol，禁 getCurrentInstance）。 */
export interface FitFormContext {
  model: ComputedRef<Record<string, unknown> | undefined>
  rules: ComputedRef<Record<string, FitFormRuleSource> | undefined>
  labelPosition: ComputedRef<'right' | 'left' | 'top'>
  labelWidth: ComputedRef<string | undefined>
  labelSuffix: ComputedRef<string | undefined>
  inline: ComputedRef<boolean>
  disabled: ComputedRef<boolean>
  readonly: ComputedRef<boolean>
  size: ComputedRef<FitSize | undefined>
  hideRequiredAsterisk: ComputedRef<boolean>
  showMessage: ComputedRef<boolean>
  addField: (field: FitFormField) => void
  removeField: (field: FitFormField) => void
}

export const FORM_CONTEXT_KEY: InjectionKey<FitFormContext> = Symbol('fit-form')

/** FormItem 注入上下文：供内部控件读取错误关联/状态/尺寸并回报 change 校验。 */
export interface FitFormItemContext {
  /** 错误提示元素 id。 */
  errorId: string
  /** aria-describedby：仅在实际展示错误时返回 id，避免悬空引用。 */
  describedBy: ComputedRef<string | undefined>
  /** 校验状态（当前仅错误态；成功/警告由控件 status prop 显式指定）。 */
  status: ComputedRef<FitFormStatus | undefined>
  /** 控件尺寸（undefined 时由控件继续向 ConfigProvider 回退）。 */
  size: ComputedRef<FitSize | undefined>
  /** 表单级禁用。 */
  disabled: ComputedRef<boolean>
  /** 表单/项级只读。 */
  readonly: ComputedRef<boolean>
  /** 控件值变化时回报，触发对应 trigger 的规则校验。 */
  validate: (trigger?: FitFormRuleTrigger) => void
}

export const FORM_ITEM_CONTEXT_KEY: InjectionKey<FitFormItemContext> = Symbol('fit-form-item')

// 模块级计数器：为每个 FormItem 生成唯一错误提示 id（aria-describedby 关联）
let formItemSeed = 0

/** 生成模块内唯一的错误提示元素 id。 */
export function nextFormItemErrorId(): string {
  return `fit-form-item-error-${++formItemSeed}`
}
