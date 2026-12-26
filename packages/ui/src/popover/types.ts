import type { FitPlacement } from '../overlay/position'

export type { FitPlacement }

/** 触发方式：click / hover / focus / manual（仅 v-model:open）。 */
export type FitPopoverTrigger = 'click' | 'hover' | 'focus' | 'manual'

/** 关闭来源：外部点击 / ESC / 触发器（再次点击、指针或焦点离开）。 */
export type FitPopoverCloseReason = 'outside' | 'escape' | 'trigger'

/** FitPopover 属性（v-model:open 控制显隐，非模态：不锁滚动、不圈焦点）。 */
export interface FitPopoverProps {
  /** 标题文本（title 插槽优先）。 */
  title?: string
  /** 内容文本（content 插槽优先）。 */
  content?: string
  /** 弹出方位（视口溢出自动 flip/shift），默认 bottom。 */
  placement?: FitPlacement
  /** 面板宽度：数字为 px，字符串原样生效，默认 180。 */
  width?: number | string
  /** 触发方式，默认 click。 */
  trigger?: FitPopoverTrigger
  /** 与触发器的间距 px，默认 12。 */
  offset?: number
  /** 是否显示指向触发器的箭头，默认 true。 */
  showArrow?: boolean
  /** 禁用：不响应触发，打开中置 true 立即关闭。 */
  disabled?: boolean
  /** 打开延迟 ms（hover/focus 触发生效），默认 0。 */
  delay?: number
  /** 关闭延迟 ms（指针移入浮层可取消），默认 200。 */
  hideDelay?: number
  /** Teleport 到 body，默认 true；false 时内联于 wrapper（画廊/演示用）。 */
  teleport?: boolean
}
