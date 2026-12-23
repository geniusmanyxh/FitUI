import type { FitColor } from '@fit-internal/theme'

/** FitBadge 属性。 */
export interface FitBadgeProps {
  /** 徽标内容：数值（超过 max 显示 `${max}+`，0 照常显示）或字符串（原样显示）。 */
  value?: number | string
  /** 数值上限，默认 99，仅对数值 value 生效。 */
  max?: number
  /** 小红点模式：不显示内容，装饰性 aria-hidden。 */
  isDot?: boolean
  /** 隐藏徽标内容（包裹的子内容仍渲染）。 */
  hidden?: boolean
  /** 语义色，默认 danger。 */
  color?: FitColor
}
