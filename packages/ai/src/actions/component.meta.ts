/** FitAiActions 组件元数据（契约见 @fit-internal/generators FitComponentMeta）。 */
export default {
  name: 'FitAiActions',
  dir: 'actions',
  category: 'feedback',
  description:
    'AI 消息操作条：复制（成功/失败反馈与短暂已复制状态）、重试、赞/踩反馈（v-model:feedback）、自定义操作与默认插槽',
  exports: ['FitAiActions'],
  docs: 'ai/actions',
  examples: ['basic', 'feedback', 'custom'],
  status: 'stable',
}
