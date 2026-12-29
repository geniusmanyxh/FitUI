/** 关闭来源：关闭按钮 / 遮罩 / ESC / 确认 / 取消。 */
export type FitDialogCloseReason = 'close-button' | 'overlay' | 'escape' | 'confirm' | 'cancel'

/** FitDialog 属性（v-model:open 控制显隐）。 */
export interface FitDialogProps {
  /** 标题（title 插槽优先）。 */
  title?: string
  /** 宽度：数字为 px，字符串原样使用，默认 500px。 */
  width?: string | number
  /** 垂直水平居中（忽略 top）。 */
  center?: boolean
  /** 距顶部距离，默认 15vh（center/fullscreen 时忽略）。 */
  top?: string
  /** 全屏铺满视口。 */
  fullscreen?: boolean
  /** 显示关闭按钮，默认 true。 */
  closable?: boolean
  /** 点击遮罩关闭，默认 true。 */
  closeOnClickOverlay?: boolean
  /** ESC 关闭（仅最顶层浮层响应），默认 true。 */
  closeOnPressEscape?: boolean
  /** 显示头部，默认 true。 */
  showHeader?: boolean
  /** 显示底部（默认取消/确定按钮，footer 插槽覆盖），默认 true。 */
  showFooter?: boolean
  /** 取消按钮文本，默认语言字典（zh-CN：取消 / en-US：Cancel）。 */
  cancelText?: string
  /** 确认按钮文本，默认语言字典（zh-CN：确定 / en-US：Confirm）。 */
  confirmText?: string
  /** 关闭前回调：返回 false 或 Promise<false> 阻止关闭。 */
  beforeClose?: () => boolean | Promise<boolean>
  /** 关闭时销毁正文内容，默认 false。 */
  destroyOnClose?: boolean
  /** 锁定 body 滚动（计数锁，多层叠加安全），默认 true。 */
  lockScroll?: boolean
  /** 头部拖拽移动，默认 false。 */
  draggable?: boolean
  /** Teleport 到 body，默认 true；false 时内联于相对定位容器（画廊/演示用）。 */
  teleport?: boolean
}
