/** FitAiConversations 组件元数据（契约见 @fit-internal/generators FitComponentMeta）。 */
export default {
  name: 'FitAiConversations',
  dir: 'conversations',
  category: 'nav',
  description:
    'AI 历史会话列表：分组与折叠、置顶排序、受控切换（v-model/aria-current）、行内重命名（Enter 提交/Esc 取消/失焦取消）与 header/item/empty/footer 插槽',
  exports: ['FitAiConversations'],
  docs: 'ai/conversations',
  examples: ['basic', 'groups', 'rename'],
  status: 'stable',
}
