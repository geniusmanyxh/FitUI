/**
 * FitDialog — 模态对话框（FModal 迁移）。
 * 焦点圈定/还原、ESC 顶层栈、滚动锁计数、Teleport 主题继承、nextZIndex 层级。
 */
// 默认 footer 复用 FitButton：按需引入时同步关联按钮样式
import '../button/style/index.css'
import './style/index.css'

export { default as FitDialog } from './dialog.vue'
export type { FitDialogProps, FitDialogCloseReason } from './types'
