/**
 * FitAiToolCall — AI 工具调用状态及结果展示（业务提供工具名、参数摘要、状态与结果摘要）。
 * 样式关联：语义 tokens 明暗自适应；参数/结果/错误纯文本安全渲染，禁止 HTML 注入。
 */
import './style/index.css'

export { default as FitAiToolCall } from './tool-call.vue'
export type { FitAiToolCallProps, FitAiToolCallStatus } from './types'
