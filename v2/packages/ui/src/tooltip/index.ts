/**
 * FitTooltip — 文字提示（FToolTip 迁移）。
 * hover/focus 触发、12 方位 flip/shift 定位、非模态（不锁滚动不圈焦点）、ESC 顶层栈。
 */
import './style/index.css'

export { default as FitTooltip } from './tooltip.vue'
export type {
  FitTooltipProps,
  FitTooltipTrigger,
  FitTooltipCloseReason,
  FitPlacement,
} from './types'
