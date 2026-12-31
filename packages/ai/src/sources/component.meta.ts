/** FitAiSources 组件元数据（契约见 @fit-internal/generators FitComponentMeta）。 */
export default {
  name: 'FitAiSources',
  dir: 'sources',
  category: 'data',
  description:
    'AI 来源引用列表：序号/标题/站点/摘要、安全 URL 校验（仅 http/https 或站内相对路径，危险协议降级为仅事件）、max 折叠展开与 item/empty 插槽',
  exports: ['FitAiSources'],
  docs: 'ai/sources',
  examples: ['basic', 'rich', 'unsafe-url'],
  status: 'stable',
}
