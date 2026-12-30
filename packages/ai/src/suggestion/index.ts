/**
 * FitAiSuggestion — AI 后续问题与推荐操作列表（可点击推荐项）。
 * 样式关联：语义 tokens 明暗自适应；禁用项原生禁用且不触发 select。
 */
import './style/index.css'

export { default as FitAiSuggestion } from './suggestion.vue'
export type { FitAiSuggestionItem, FitAiSuggestionProps } from './types'
