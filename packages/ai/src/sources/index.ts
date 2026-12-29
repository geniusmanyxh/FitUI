/**
 * FitAiSources — AI 来源引用列表（序号、标题、文档信息、安全引用跳转）。
 * 样式关联：语义 tokens 明暗自适应；危险 URL 不渲染为可导航链接。
 */
import './style/index.css'

export { default as FitAiSources } from './sources.vue'
export type { FitAiSource, FitAiSourcesProps } from './types'
