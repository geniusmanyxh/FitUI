/**
 * FitAiMarkdown — AI Markdown 内容渲染（安全转义 + shiki 按需异步高亮）。
 * 样式关联：语义 tokens 明暗自适应，高亮配色与 C11 CodeBlock 同一映射。
 */
import './style/index.css'

export { default as FitAiMarkdown } from './markdown.vue'
export type { FitAiMarkdownProps } from './types'
