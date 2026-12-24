/**
 * FitPopover — 气泡卡片（FPopover 迁移，visible → v-model:open）。
 * click/hover/focus/manual 触发、标题/内容插槽、外部点击与 ESC 关闭、关闭后焦点还原。
 */
import './style/index.css'

export { default as FitPopover } from './popover.vue'
export type {
  FitPopoverProps,
  FitPopoverTrigger,
  FitPopoverCloseReason,
  FitPlacement,
} from './types'
