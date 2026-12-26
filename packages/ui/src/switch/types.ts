import type { FitSize } from '@fit-internal/theme'
import type { FitFormStatus } from '../form/types'

/** 开关可承载的值类型。 */
export type FitSwitchValue = boolean | string | number

/** FitSwitch 属性（size/disabled 依次继承 FormItem / ConfigProvider）。 */
export interface FitSwitchProps {
  /** 开关值：默认 boolean，可用 activeValue/inactiveValue 自定义。 */
  modelValue?: FitSwitchValue
  /** 禁用：原生 disabled，阻断切换。 */
  disabled?: boolean
  /** 只读：aria-readonly，阻断切换但保持可聚焦。 */
  readonly?: boolean
  /** 尺寸档位（sm/md/lg），默认 md。 */
  size?: FitSize
  /** 校验状态：error/success/warning 边框着色。 */
  status?: FitFormStatus
  /** 加载中：aria-busy/aria-disabled，保持可聚焦，阻断切换并显示 spinner。 */
  loading?: boolean
  /** 打开态文本。 */
  activeText?: string
  /** 关闭态文本。 */
  inactiveText?: string
  /** 打开态自定义值，默认 true。 */
  activeValue?: FitSwitchValue
  /** 关闭态自定义值，默认 false。 */
  inactiveValue?: FitSwitchValue
  /** 切换前钩子：返回 false（或 resolve false / reject）取消本次切换；期间显示 pending spinner。 */
  beforeChange?: () => boolean | Promise<boolean>
}
