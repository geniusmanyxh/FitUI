import type { FitSize } from '@fit-internal/theme'

/** FitSpace 排列方向：水平 / 垂直。 */
export type FitSpaceDirection = 'horizontal' | 'vertical'

/** FitSpace 交叉轴对齐：start / center / end / baseline / stretch。 */
export type FitSpaceAlign = 'start' | 'center' | 'end' | 'baseline' | 'stretch'

/** FitSpace 主轴对齐：start / center / end / between / around / evenly。 */
export type FitSpaceJustify = 'start' | 'center' | 'end' | 'between' | 'around' | 'evenly'

/** FitSpace 间距大小：预设档位 sm/md/lg（8/12/16px）或自定义像素数。 */
export type FitSpaceSize = FitSize | number

/** FitSpace 属性。 */
export interface FitSpaceProps {
  /** 排列方向，默认 'horizontal'。 */
  direction?: FitSpaceDirection
  /** 间距大小：预设 sm/md/lg（8/12/16px）或自定义像素数（负数按 0 处理），默认 'md'。 */
  size?: FitSpaceSize
  /** 是否允许换行（flex-wrap: wrap），默认 false。 */
  wrap?: boolean
  /** 交叉轴对齐；缺省时水平方向为 'center'，垂直方向为 'stretch'。 */
  align?: FitSpaceAlign
  /** 主轴对齐，默认 'start'。 */
  justify?: FitSpaceJustify
  /** 分隔符文本（渲染在相邻子项之间）；空字符串不渲染；也可经 split 插槽自定义内容。 */
  split?: string
  /** 是否占满整行（display: flex; width: 100%），默认 false（inline-flex）。 */
  block?: boolean
}
