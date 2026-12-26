import type { FitSize } from '@fit-internal/theme'
import type { FitFormStatus } from '../form/types'

/** 手动缩放方向。 */
export type FitTextareaResize = 'none' | 'both' | 'horizontal' | 'vertical'

/** 自适应高度配置。 */
export interface FitTextareaAutosize {
  /** 最小行数。 */
  minRows?: number
  /** 最大行数：超出后固定高度并出现纵向滚动。 */
  maxRows?: number
}

/** FitTextarea 属性（size/disabled/status 依次继承 FormItem / ConfigProvider）。 */
export interface FitTextareaProps {
  /** 绑定值（受控 v-model）。 */
  modelValue?: string
  /** 占位文本。 */
  placeholder?: string
  /** 禁用：原生 disabled。 */
  disabled?: boolean
  /** 只读：原生 readonly，保持可聚焦。 */
  readonly?: boolean
  /** 最大输入长度（原生 maxlength 硬限制；超出如程序化赋值标记 is-invalid）。 */
  maxlength?: number
  /** 最小输入长度（原生 minlength；不足标记 is-invalid）。 */
  minlength?: number
  /** 字数统计：需配合 maxlength。 */
  showWordLimit?: boolean
  /** 手动缩放方向，默认 none。 */
  resize?: FitTextareaResize
  /** 自适应高度：true 或 { minRows, maxRows }，默认 false。 */
  autosize?: boolean | FitTextareaAutosize
  /** 尺寸档位（sm/md/lg），默认 md。 */
  size?: FitSize
  /** 校验状态：error/success/warning 边框着色。 */
  status?: FitFormStatus
  /** 初始可见行数，默认 2。 */
  rows?: number
  /** 原生 textarea name。 */
  name?: string
  /** 可访问名称：原生 textarea aria-label。 */
  label?: string
  /** 原生 textarea id；缺省生成稳定 id（fit-textarea-N，禁实例 UID）。 */
  id?: string
  /** 自动聚焦。 */
  autofocus?: boolean
  /** 关联表单 id（原生 form 属性）。 */
  form?: string
  /** 说明元素 id（aria-describedby，与计数/FormItem 错误 id 合并）。 */
  describedBy?: string
  /** 值变化/失焦时回报 FormItem 校验，默认 true。 */
  validateEvent?: boolean
}
