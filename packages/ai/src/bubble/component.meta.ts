/** FitAiBubble 组件元数据（契约见 @fit-internal/generators FitComponentMeta）。 */
export default {
  name: 'FitAiBubble',
  dir: 'bubble',
  category: 'data',
  description:
    'AI 消息气泡：user 右 / assistant 左 / system 居中，pending/streaming/error/cancelled 状态呈现与头像/名称/内容插槽',
  exports: ['FitAiBubble'],
  docs: 'ai/bubble',
  examples: ['roles', 'streaming', 'slots'],
  status: 'stable',
}
