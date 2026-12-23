import type { FitSize } from '@fit-internal/theme'
import type { FitFormStatus } from '../form/types'

/** 复选框可承载的值类型。 */
export type FitCheckboxValue = string | number | boolean

/** FitCheckbox 属性（size/disabled 依次继承 CheckboxGroup / FormItem / ConfigProvider）。 */
export interface FitCheckboxProps {
  /** 选中值：独立使用为 boolean（或 trueValue/falseValue 自定义值）；组内为数组（由组承载）。 */
  modelValue?: FitCheckboxValue | FitCheckboxValue[]
  /** 组内标识值；缺省回退 label。 */
  value?: FitCheckboxValue
  /** 标签文本（默认插槽优先）。 */
  label?: string
  /** 半选态：aria-checked=mixed，视觉上显示横杠。 */
  indeterminate?: boolean
  /** 禁用：原生 disabled，阻断切换。 */
  disabled?: boolean
  /** 只读：aria-readonly，阻断切换但保持可聚焦。 */
  readonly?: boolean
  /** 尺寸档位（sm/md/lg），默认 md。 */
  size?: FitSize
  /** 校验状态：error/success/warning 边框着色。 */
  status?: FitFormStatus
  /** 边框样式：整个选项带边框。 */
  border?: boolean
  /** 选中时的自定义值（设置后 modelValue 与其全等比较）。 */
  trueValue?: FitCheckboxValue
  /** 未选中时的自定义值，默认 false。 */
  falseValue?: FitCheckboxValue
  /** 原生 input name。 */
  name?: string
}

/** FitCheckboxGroup 属性：向子复选框提供数组 model 与默认 size/disabled。 */
export interface FitCheckboxGroupProps {
  /** 选中值数组。 */
  modelValue?: FitCheckboxValue[]
  /** 整组禁用。 */
  disabled?: boolean
  /** 子复选框默认尺寸。 */
  size?: FitSize
  /** 最少选中数：达到下限后取消勾选不生效。 */
  min?: number
  /** 最多选中数：达到上限后新增勾选不生效。 */
  max?: number
}
