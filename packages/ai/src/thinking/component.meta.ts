/** FitAiThinking 组件元数据（契约见 @fit-internal/generators FitComponentMeta）。 */
export default {
  name: 'FitAiThinking',
  dir: 'thinking',
  category: 'feedback',
  description:
    'AI 思考过程摘要：展示业务提供的公开进度与步骤（不请求模型、不暴露隐藏推理内容）、可折叠 aria-expanded、running 动效与 reduced-motion、状态播报与 title/default/status 插槽',
  exports: ['FitAiThinking'],
  docs: 'ai/thinking',
  examples: ['basic', 'steps', 'collapsible', 'slots'],
  status: 'stable',
}
