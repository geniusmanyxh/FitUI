import type { FitSize } from '@fit-internal/theme'
import type { FitFormStatus } from '../form/types'
import type { FitPlacement } from '../overlay/position'

/** 日期区间绑定值：[开始日期, 结束日期]（均为 YYYY-MM-DD 本地日期字符串），空值为 null。 */
export type FitDateRangeValue = [string, string] | null

/** 快捷范围项：点击后选中 [start, end] 并关闭浮层。 */
export interface FitDateRangePreset {
  /** 快捷项文案。 */
  label: string
  /** 快捷项对应的日期区间 [开始, 结束]（YYYY-MM-DD 本地日期字符串，开始不得晚于结束）。 */
  value: [string, string]
}

/** FitDateRangePicker 属性（v-model 绑定 modelValue、v-model:open 控制浮层；size/disabled/status 依次继承 FormItem / ConfigProvider）。 */
export interface FitDateRangePickerProps {
  /** 占位文本，默认语言字典（zh-CN：「请选择日期范围」/ en-US：Select date range）。 */
  placeholder?: string
  /** 禁用。 */
  disabled?: boolean
  /** 只读：可聚焦查看但不可打开或修改。 */
  readonly?: boolean
  /** 可清空：有值且悬停/聚焦/展开时显示清空按钮，清空为 null。 */
  clearable?: boolean
  /** 尺寸档位（sm/md/lg），默认 md。 */
  size?: FitSize
  /** 校验状态：error/success/warning 边框着色。 */
  status?: FitFormStatus
  /** 禁用日期判定：返回 true 表示该日期不可选（与 min/max 叠加；仅限制区间端点，区间可跨越禁用日期）。 */
  disabledDate?: (date: string) => boolean
  /** 最小可选日期（YYYY-MM-DD，含边界；非法值忽略）。 */
  min?: string
  /** 最大可选日期（YYYY-MM-DD，含边界；非法值忽略）。 */
  max?: string
  /** 快捷范围项列表（如最近 7 天/最近 30 天/本月），点击即选中并关闭；倒序或含禁用端点的项不可用。 */
  presets?: FitDateRangePreset[]
  /** 浮层弹出方位，默认 bottom-start。 */
  placement?: FitPlacement
  /** 浮层传送到 body（fixed 定位），false 时内联 absolute。 */
  teleport?: boolean
  /** 原生表单字段名（渲染 hidden input，值为 start,end）。 */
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
