import type { FitSize } from '@fit-internal/theme'
import type { FitFormStatus } from '../form/types'
import type { FitPlacement } from '../overlay/position'

/** 时间绑定值：HH:mm:ss 本地时间字符串，空值为 null。 */
export type FitTimeValue = string | null

/** FitTimePicker 属性（v-model 绑定 modelValue、v-model:open 控制浮层；size/disabled/status 依次继承 FormItem / ConfigProvider）。 */
export interface FitTimePickerProps {
  /** 占位文本，默认语言字典（zh-CN：「请选择时间」/ en-US：Select time）。 */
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
  /** 步长（秒），默认 1；合法值为 1/2/3/4/5/6/10/12/15/20/30 或 60/120/180/300/600/900/1200/1800/3600，非法值回退 1。 */
  step?: number
  /** 最小可选时间（HH:mm:ss，含边界；非法值忽略）。 */
  min?: string
  /** 最大可选时间（HH:mm:ss，含边界；非法值忽略）。 */
  max?: string
  /** 禁用时间判定：返回 true 表示该时间不可选（与 min/max 叠加，按当前其他分量组合并钳制后的候选时间判定）。 */
  disabledTime?: (time: string) => boolean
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
