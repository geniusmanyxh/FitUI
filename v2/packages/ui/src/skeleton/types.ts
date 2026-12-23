/** FitSkeleton 属性。 */
export interface FitSkeletonProps {
  /** 加载中：true 显示骨架，false 渲染默认插槽内容，默认 true。 */
  loading?: boolean
  /** 段落行数，默认 3。 */
  rows?: number
  /** 加载动画（shimmer），默认 true；prefers-reduced-motion 下自动关闭。 */
  animated?: boolean
  /** 骨架形态，默认 text。 */
  type?: 'text' | 'image' | 'custom'
  /** image 形态下显示圆形头像占位，默认 false。 */
  avatar?: boolean
  /** 显示标题占位，默认 true。 */
  title?: boolean
  /** 显示段落占位，默认 true。 */
  paragraph?: boolean
  /** 激活态（is-active，加深占位底色），默认 true。 */
  active?: boolean
  /** 延迟显示骨架的毫秒数（防闪烁），默认 0 不延迟。 */
  throttle?: number
}

/** FitSkeletonItem 变体。 */
export type FitSkeletonItemVariant =
  | 'text'
  | 'image'
  | 'circle'
  | 'rect'
  | 'button'
  | 'p'
  | 'h1'
  | 'h3'
  | 'caption'

/** FitSkeletonItem 属性：单个骨架占位元素。 */
export interface FitSkeletonItemProps {
  /** 占位形态，默认 text。 */
  variant?: FitSkeletonItemVariant
  /** 宽度：数字转 px，字符串原样透传。 */
  width?: number | string
  /** 高度：数字转 px，字符串原样透传。 */
  height?: number | string
}
