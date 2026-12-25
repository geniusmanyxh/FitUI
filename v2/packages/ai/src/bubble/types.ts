import type { FitAiMessage } from '../types'

/** FitAiBubble 属性。 */
export interface FitAiBubbleProps {
  /** 消息数据（受控）：role 决定布局方位，status 驱动状态呈现。 */
  message: FitAiMessage
}
