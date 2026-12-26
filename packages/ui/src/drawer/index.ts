/**
 * FitDrawer — 滑出式抽屉（FDrawer 迁移）。
 * 与 FitDialog 共享 ESC 顶层栈/焦点圈定；滚动锁计数与 nextZIndex 经冻结 overlay 模块。
 */
// 默认 footer 复用 FitButton：按需引入时同步关联按钮样式
import '../button/style/index.css'
import './style/index.css'

export { default as FitDrawer } from './drawer.vue'
export type {
  FitDrawerProps,
  FitDrawerCloseReason,
  FitDrawerPosition,
  FitDrawerSize,
} from './types'
