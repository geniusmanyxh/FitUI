import type { FitSize } from '@fit-internal/theme'
import type { FitFormStatus } from '../form/types'
import type { FitPlacement } from '../overlay/position'

/** 日期绑定值：YYYY-MM-DD 本地日期字符串，空值为 null。 */
export type FitDateValue = string | null

/** 快捷选择项：点击后选中 value 并关闭浮层。 */
export interface FitDatePreset {
  /** 快捷项文案。 */
  label: string
  /** 快捷项对应的日期值（YYYY-MM-DD 本地日期字符串）。 */
  value: string
}

/** FitDatePicker 属性（v-model 绑定 modelValue、v-model:open 控制浮层；size/disabled/status 依次继承 FormItem / ConfigProvider）。 */
export interface FitDatePickerProps {
  /** 占位文本，默认语言字典（zh-CN：「请选择日期」/ en-US：Select date）。 */
  placeholder?: string
  /** 禁用。 */
  disabled?: boolean
  /** 只读：可聚焦查看但不可打开或修改。 */
  readonly?: boolean
  /** 可清空：有值且悬停/聚焦时显示清空按钮，清空为 null。 */
  clearable?: boolean
  /** 尺寸档位（sm/md/lg），默认 md。 */
  size?: FitSize
  /** 校验状态：error/success/warning 边框着色。 */
  status?: FitFormStatus
  /** 禁用日期判定：返回 true 表示该日期不可选（与 min/max 叠加）。 */
  disabledDate?: (date: string) => boolean
  /** 最小可选日期（YYYY-MM-DD，含边界；非法值忽略）。 */
  min?: string
  /** 最大可选日期（YYYY-MM-DD，含边界；非法值忽略）。 */
  max?: string
  /** 快捷选择项列表（如今天/昨天/一周前），点击即选中并关闭。 */
  presets?: FitDatePreset[]
  /** 浮层弹出方位，默认 bottom-start。 */
  placement?: FitPlacement
  /** 浮层传送到 body（fixed 定位），false 时内联 absolute。 */
  teleport?: boolean
  /** 原生表单字段名（渲染 hidden input）。 */
  name?: string
  /** 触发器元素 id；缺省生成稳定 id（禁实例 UID）。 */
  id?: string
  /** 可访问名称前缀（与当前显示值组合为 aria-label，保证包含可见文本）。 */
  label?: string
  /** 必填语义：aria-required。 */
  required?: boolean
  /** 说明元素 id（aria-describedby，与 FormItem 错误 id 合并）。 */
  describedBy?: string
  /** 值变化/失焦时回报 FormItem 校验，默认 true。 */
  validateEvent?: boolean
}
