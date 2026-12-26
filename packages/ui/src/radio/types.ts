import type { FitSize } from '@fit-internal/theme'
import type { FitFormStatus } from '../form/types'

/** 单选框可承载的值类型。 */
export type FitRadioValue = string | number | boolean

/** FitRadio 属性（size/disabled 依次继承 RadioGroup / FormItem / ConfigProvider）。 */
export interface FitRadioProps {
  /** 选中值：与 value 全等比较；组内由组承载。 */
  modelValue?: FitRadioValue
  /** 本选项的值（必填）。 */
  value: FitRadioValue
  /** 标签文本（默认插槽优先）。 */
  label?: string
  /** 禁用：原生 disabled，阻断选择。 */
  disabled?: boolean
  /** 只读：aria-readonly，阻断选择但保持可聚焦。 */
  readonly?: boolean
  /** 尺寸档位（sm/md/lg），默认 md。 */
  size?: FitSize
  /** 校验状态：error/success/warning 边框着色。 */
  status?: FitFormStatus
  /** 原生 input name；组内自动使用组的唯一 name（方向键互斥）。 */
  name?: string
}

/** FitRadioGroup 属性：向子单选框提供 model 与默认 size/disabled/name。 */
export interface FitRadioGroupProps {
  /** 选中值。 */
  modelValue?: FitRadioValue
  /** 整组禁用。 */
  disabled?: boolean
  /** 子单选框默认尺寸。 */
  size?: FitSize
  /** 原生组 name；缺省自动生成唯一 name，保证方向键组内互斥。 */
  name?: string
}
