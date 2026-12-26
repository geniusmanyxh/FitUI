/**
 * FitSelect — 选择器。
 * 受控 v-model（单选/多选）、分组选项、可搜索（IME 保护）、可清空；
 * 完整 listbox 键盘模式与表单集成，浮层经 nextZIndex + teleportProps + position.ts。
 */
import './style/index.css'

export { default as FitSelect } from './select.vue'
export type { FitSelectOption, FitSelectProps, FitSelectValue } from './types'
