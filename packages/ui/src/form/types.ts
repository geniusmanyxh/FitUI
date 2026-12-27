import type { FitSize } from '@fit-internal/theme'

/** 表单控件校验状态（checkbox/radio/switch 等控件的 status 共用）。 */
export type FitFormStatus = 'error' | 'success' | 'warning'

/** 规则触发时机。 */
export type FitFormRuleTrigger = 'change' | 'blur'

/**
 * 内置规则类型。
 * 相对旧版删除了 enum/hex（旧引擎对其恒判失败，属缺陷，见 C04 报告破坏性变更说明）。
 */
export type FitFormRuleType =
  | 'string'
  | 'number'
  | 'boolean'
  | 'integer'
  | 'float'
  | 'array'
  | 'object'
  | 'date'
  | 'url'
  | 'email'
  | 'regexp'
  | 'method'

/** 表单校验规则：同步或异步（validator 支持 callback / 返回 boolean / Promise）。 */
export interface FitFormRule {
  /** 必填：undefined/null/''（数组为空）视为未填。 */
  required?: boolean
  /** 校验失败提示文案；缺省使用当前语言字典（显式设置优先）。 */
  message?: string
  /** 触发时机；缺省在任意触发下都执行。 */
  trigger?: FitFormRuleTrigger | FitFormRuleTrigger[]
  /** 数值型为数值下限；string/array 为长度下限。 */
  min?: number
  /** 数值型为数值上限；string/array 为长度上限。 */
  max?: number
  /** string/array 的精确长度。 */
  len?: number
  /** 正则校验（对字符串值匹配）。 */
  pattern?: RegExp
  /** 内置类型校验。 */
  type?: FitFormRuleType
  /** 自定义校验：可调用 callback、返回 boolean 或返回 Promise。 */
  validator?: (
    rule: FitFormRule,
    value: unknown,
    callback: (error?: string | Error) => void,
  ) => void | boolean | Promise<void | boolean>
}

/** FitForm 属性。 */
export interface FitFormProps {
  /** 表单数据对象（键与 FormItem 的 prop 对应）。 */
  model?: Record<string, unknown>
  /** 校验规则表：键为字段 prop。 */
  rules?: Record<string, FitFormRule | FitFormRule[]>
  /** 标签位置，默认 right。 */
  labelPosition?: 'right' | 'left' | 'top'
  /** 标签宽度（CSS 长度，如 '120px'）。 */
  labelWidth?: string
  /** 标签后缀（如 ':'）。 */
  labelSuffix?: string
  /** 行内表单：表单项横向排列。 */
  inline?: boolean
  /** 整表禁用：经上下文传导到内部控件。 */
  disabled?: boolean
  /** 内部控件默认尺寸（继承 ConfigProvider）。 */
  size?: FitSize
  /** 隐藏必填星号。 */
  hideRequiredAsterisk?: boolean
  /** 是否显示校验错误提示，默认 true。 */
  showMessage?: boolean
}

/** FitFormItem 属性。 */
export interface FitFormItemProps {
  /** 标签文本。 */
  label?: string
  /** 标签宽度，覆盖 Form 的 labelWidth。 */
  labelWidth?: string
  /** 字段键：对应 Form model 的键，注册校验/重置。 */
  prop?: string
  /** 显式必填；缺省由规则的 required 推导。 */
  required?: boolean
  /** 项级规则，与 Form rules[prop] 合并（项级在前）。 */
  rules?: FitFormRule | FitFormRule[]
  /** 外部错误文案：设置后覆盖内部校验结果。 */
  error?: string
  /** 内部控件尺寸，覆盖 Form size。 */
  size?: FitSize
  /** label 的 for（指向控件 id）；缺省不渲染 for，避免误关联。 */
  for?: string
  /** 标签后缀，覆盖 Form labelSuffix。 */
  labelSuffix?: string
  /** 是否显示错误提示，覆盖 Form showMessage。 */
  showMessage?: boolean
}
