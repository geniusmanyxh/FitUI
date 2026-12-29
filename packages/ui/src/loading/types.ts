/** 指示器形态：旋转环 / 脉冲 / 三点。 */
export type FitLoadingType = 'spin' | 'pulse' | 'dots'

/** 指示器尺寸：sm=16 / md=24 / lg=32（替代旧 small/medium/large）。 */
export type FitLoadingSize = 'sm' | 'md' | 'lg'

/** FitLoading 属性（组件形态；指令形态见 vLoading）。 */
export interface FitLoadingProps {
  /** 加载文案（无文案时以语言字典 aria-label 兜底）。 */
  text?: string
  /** 指示器形态，默认 spin。 */
  type?: FitLoadingType
  /** 指示器尺寸，默认 md。 */
  size?: FitLoadingSize
  /** 全屏遮罩：Teleport 到 body + nextZIndex + teleportProps 主题继承，默认 false。 */
  fullscreen?: boolean
  /** fullscreen 时锁定 body 滚动（计数锁），默认 false。 */
  lock?: boolean
  /** 是否加载中：独立/全屏形态控制显隐，覆盖容器形态控制覆盖层，默认 true。 */
  loading?: boolean
}
