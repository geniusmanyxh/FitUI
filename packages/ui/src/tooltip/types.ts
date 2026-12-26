import type { FitPlacement } from '../overlay/position'

export type { FitPlacement }

/** 触发方式：hover（兼键盘 focus）/ focus / manual（仅 v-model:open）。 */
export type FitTooltipTrigger = 'hover' | 'focus' | 'manual'

/** 关闭来源：ESC / 指针离开 / 焦点离开。 */
export type FitTooltipCloseReason = 'escape' | 'leave' | 'blur'

/** FitTooltip 属性（v-model:open 控制显隐，非模态：不锁滚动、不圈焦点）。 */
export interface FitTooltipProps {
  /** 提示文本。 */
  content?: string
  /** 弹出方位（视口溢出自动 flip/shift），默认 top。 */
  placement?: FitPlacement
  /** 触发方式，默认 hover（键盘 focus 同样触发）。 */
  trigger?: FitTooltipTrigger
  /** 打开延迟 ms，默认 0。 */
  delay?: number
  /** 关闭延迟 ms（指针/焦点移入浮层可取消），默认 200。 */
  hideDelay?: number
  /** 与触发器的间距 px，默认 8。 */
  offset?: number
  /** 禁用：不响应触发，打开中置 true 立即关闭。 */
  disabled?: boolean
  /** Teleport 到 body，默认 true；false 时内联于 wrapper（画廊/演示用）。 */
  teleport?: boolean
}
