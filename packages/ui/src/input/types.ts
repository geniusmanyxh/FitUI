import type { FitSize } from '@fit-internal/theme'
import type { FitFormStatus } from '../form/types'
import type { FitIconData } from '../icon'

/**
 * 输入框原生类型。
 * 相对旧版移除 textarea（改用 FitTextarea，破坏性变更）。
 */
export type FitInputType = 'text' | 'password' | 'number' | 'email' | 'url' | 'tel' | 'search'

/** FitInput 属性（size/disabled/status 依次继承 FormItem / ConfigProvider）。 */
export interface FitInputProps {
  /** 绑定值（受控 v-model）。 */
  modelValue?: string
  /** 原生类型，默认 text。 */
  type?: FitInputType
  /** 尺寸档位（sm/md/lg），默认 md。 */
  size?: FitSize
  /** 校验状态：error/success/warning 边框着色（替代旧版 invalid:boolean）。 */
  status?: FitFormStatus
  /** 禁用：原生 disabled。 */
  disabled?: boolean
  /** 只读：原生 readonly，保持可聚焦。 */
  readonly?: boolean
  /** 可清空：有值且悬停/聚焦时显示清空按钮。 */
  clearable?: boolean
  /** 密码切换：type 视为 password，显示明文切换按钮。 */
  showPassword?: boolean
  /** 占位文本。 */
  placeholder?: string
  /** 最大输入长度（原生 maxlength）。 */
  maxlength?: number | string
  /** 最小输入长度（原生 minlength）。 */
  minlength?: number | string
  /** 字数统计：需配合 maxlength，仅 text 类型且非禁用/只读时显示。 */
  showWordLimit?: boolean
  /** 必填语义：aria-required。 */
  required?: boolean
  /** 说明元素 id（aria-describedby，与 FormItem 错误 id 合并）。 */
  describedBy?: string
  /** 原生 input id；缺省生成稳定 id（fit-input-N，禁实例 UID）。 */
  id?: string
  /** 可访问名称：原生 input aria-label。 */
  label?: string
  /** 原生 tabindex。 */
  tabindex?: number | string
  /** 自动聚焦。 */
  autofocus?: boolean
  /** 显示格式化：model → 展示值。 */
  formatter?: (value: string) => string
  /** 输入解析：展示值 → model（先于 emit）。 */
  parser?: (value: string) => string
  /** 首图标数据（prefix 插槽优先；ADR-004 禁字符串图标名）。 */
  prefixIcon?: FitIconData
  /** 尾图标数据（suffix 插槽优先）。 */
  suffixIcon?: FitIconData
  /** 原生 input name。 */
  name?: string
  /** 值变化/失焦时回报 FormItem 校验，默认 true。 */
  validateEvent?: boolean
  /** 原生 input 行内样式。 */
  inputStyle?: Record<string, string>
}
