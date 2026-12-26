import type { FitIconData } from '../icon/types'

/** FitResult 属性。 */
export interface FitResultProps {
  /** 结果状态（旧版 error 已更名为 danger），默认 info。 */
  status?: 'success' | 'warning' | 'danger' | 'info'
  /** 标题（可被 title 插槽覆盖）。 */
  title?: string
  /** 副标题（可被 subTitle 插槽覆盖）。 */
  subTitle?: string
  /** 自定义状态图标数据对象（旧版字符串图标名的破坏性替代）。 */
  icon?: FitIconData
}
