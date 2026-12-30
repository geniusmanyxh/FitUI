/** FitAiToolCall 组件元数据（契约见 @fit-internal/generators FitComponentMeta）。 */
export default {
  name: 'FitAiToolCall',
  dir: 'tool-call',
  category: 'data',
  description:
    'AI 工具调用状态与结果展示：pending/running/success/error 状态标签（可访问文本）、参数/结果/错误纯文本等宽渲染、长内容滚动折叠、错误重试与 icon/arguments/result/actions 插槽',
  exports: ['FitAiToolCall'],
  docs: 'ai/tool-call',
  examples: ['basic', 'status', 'collapsible', 'slots'],
  status: 'stable',
}
