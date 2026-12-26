/** FitMessage 组件元数据（契约见 @fit-internal/generators FitComponentMeta）。 */
export default {
  name: 'FitMessage',
  dir: 'message',
  category: 'feedback',
  description: '消息：响应式队列 + useMessage()，显式宿主 Teleport 顶部居中，grouping 合并计数',
  exports: ['FitMessage', 'FitMessageHost', 'useMessage'],
  docs: 'components/message',
  examples: ['basic', 'options'],
  status: 'stable',
}
