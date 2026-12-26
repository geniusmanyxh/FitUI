import type { FitSize } from '@fit-internal/theme'
import type { FitFormStatus } from '../form/types'

/** FitInputNumber 属性（size/disabled/status 依次继承 FormItem / ConfigProvider）。 */
export interface FitInputNumberProps {
  /** 绑定值（受控 v-model）；null 表示空值。 */
  modelValue?: number | null
  /** 下限，默认 -Infinity。 */
  min?: number
  /** 上限，默认 Infinity。 */
  max?: number
  /** 步长，默认 1。 */
  step?: number
  /** 严格步进：提交值取整到 step 的倍数。 */
  stepStrictly?: boolean
  /** 小数精度：提交值按位数四舍五入，输入中超位小数即时截断。 */
  precision?: number
  /** 尺寸档位（sm/md/lg），默认 md。 */
  size?: FitSize
  /** 校验状态：error/success/warning 边框着色。 */
  status?: FitFormStatus
  /** 禁用：原生 disabled + 步进按钮禁用。 */
  disabled?: boolean
  /** 只读：阻断输入提交与步进，保持可聚焦。 */
  readonly?: boolean
  /** 显示步进按钮，默认 true。 */
  controls?: boolean
  /** 按钮位置：'right' 时右侧竖排（上加下减）；缺省左右两侧。 */
  controlsPosition?: 'right'
  /** 原生 input name。 */
  name?: string
  /** 可访问名称：原生 input aria-label。 */
  label?: string
  /** 占位文本。 */
  placeholder?: string
  /** 原生 input id；缺省生成稳定 id（fit-input-number-N，禁实例 UID）。 */
  id?: string
  /** 值变化/失焦时回报 FormItem 校验，默认 true。 */
  validateEvent?: boolean
  /** 清空提交值：null / 具体数值 / 'min' / 'max'，默认 null。 */
  valueOnClear?: number | null | 'min' | 'max'
}
