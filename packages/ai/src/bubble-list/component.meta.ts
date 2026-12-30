/** FitAiBubbleList 组件元数据（契约见 @fit-internal/generators FitComponentMeta）。 */
export default {
  name: 'FitAiBubbleList',
  dir: 'bubble-list',
  category: 'data',
  description:
    'AI 消息列表：受控 items 渲染 FitAiBubble，自动跟随滚动到底，上滚暂停跟随并以「新消息」按钮回底恢复，支持向上加载历史与 prepend 位置锚定、分批渲染，流式增量稳定 key 不重建',
  exports: ['FitAiBubbleList'],
  docs: 'ai/bubble-list',
  examples: ['basic', 'follow', 'history', 'batch'],
  status: 'stable',
}
