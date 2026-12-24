import type { FitIconData } from '../icon/types'

/** FitAlert 属性。 */
export interface FitAlertProps {
  /** 提示语义类型（旧版 error 已更名为 danger），默认 info。 */
  type?: 'success' | 'warning' | 'danger' | 'info'
  /** 标题（可被 title 插槽覆盖）。 */
  title?: string
  /** 描述文字（可被默认插槽覆盖）。 */
  description?: string
  /** 是否显示关闭按钮，默认 false；点击后自隐藏并发出 close。 */
  closable?: boolean
  /** 是否显示类型图标，默认 false。 */
  showIcon?: boolean
  /** 自定义图标数据对象（旧版字符串图标名的破坏性替代）。 */
  icon?: FitIconData
}
