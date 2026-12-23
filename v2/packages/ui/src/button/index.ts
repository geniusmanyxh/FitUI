/**
 * FitButton / FitButtonGroup — 按钮与按钮组。
 * 样式关联：语义色 × 变体 × 尺寸，交互态由组件层 color-mix 派生。
 */
import './style/index.css'

export { default as FitButton } from './button.vue'
export { default as FitButtonGroup } from './button-group.vue'
export type { FitButtonProps, FitButtonGroupProps } from './types'
