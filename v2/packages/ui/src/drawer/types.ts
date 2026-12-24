/** 关闭来源：关闭按钮（含默认 footer 关闭钮）/ 遮罩 / ESC。 */
export type FitDrawerCloseReason = 'close-button' | 'overlay' | 'escape'

/** 滑出方向：右（默认）/ 左 / 上 / 下（与旧 FDrawer 方向值一致，保留不变）。 */
export type FitDrawerPosition = 'left' | 'right' | 'top' | 'bottom'

/** 尺寸档位：sm=300 / md=500 / lg=700（替代旧 small/medium/large），数字为自定义 px。 */
export type FitDrawerSize = 'sm' | 'md' | 'lg' | number

/** FitDrawer 属性（v-model:open 控制显隐）。 */
export interface FitDrawerProps {
  /** 滑出方向，默认 right。 */
  position?: FitDrawerPosition
  /** 尺寸：left/right 为宽度、top/bottom 为高度，默认 md（500px）。 */
  size?: FitDrawerSize
  /** 标题（header 插槽覆盖整个头部）。 */
  title?: string
  /** 显示关闭按钮，默认 true。 */
  closable?: boolean
  /** 渲染遮罩，默认 true。 */
  mask?: boolean
  /** 点击遮罩关闭，默认 true。 */
  maskClosable?: boolean
  /** ESC 关闭（仅最顶层浮层响应），默认 true。 */
  closeOnPressEscape?: boolean
  /** 显示底部（默认单个关闭按钮，footer 插槽覆盖），默认 false。 */
  showFooter?: boolean
  /** 关闭前回调：返回 false 或 Promise<false> 阻止关闭。 */
  beforeClose?: () => boolean | Promise<boolean>
  /** 关闭时销毁正文内容，默认 false。 */
  destroyOnClose?: boolean
  /** 锁定 body 滚动（计数锁，多层叠加安全），默认 true。 */
  lockScroll?: boolean
  /** Teleport 到 body，默认 true；false 时内联于相对定位容器（画廊/演示用）。 */
  teleport?: boolean
}
