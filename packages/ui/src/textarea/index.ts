/**
 * FitTextarea — 文本域。
 * 受控 v-model + IME 组合保护；字数统计、手动缩放与 autosize 自适应高度。
 */
import './style/index.css'

export { default as FitTextarea } from './textarea.vue'
export type { FitTextareaProps, FitTextareaResize, FitTextareaAutosize } from './types'
