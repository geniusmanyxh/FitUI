/** FitAiChat 组件元数据（契约见 @fit-internal/generators FitComponentMeta）。 */
export default {
  name: 'FitAiChat',
  dir: 'chat',
  category: 'nav',
  description:
    'AI 会话布局：消息区 + 提示词区 + 输入区默认组合 FitAiBubbleList/FitAiPrompts/FitAiSender，各区域可插槽替换，容器内滚动页面不溢出，不内嵌模型请求',
  exports: ['FitAiChat', 'FitAiConfigProvider'],
  docs: 'ai/chat',
  examples: ['basic', 'full-chat', 'locale', 'state-matrix'],
  status: 'stable',
}
