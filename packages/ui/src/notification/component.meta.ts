/** FitNotification 组件元数据（契约见 @fit-internal/generators FitComponentMeta）。 */
export default {
  name: 'FitNotification',
  dir: 'notification',
  category: 'feedback',
  description:
    '通知：响应式队列 + useNotification()，显式宿主四象限独立堆叠，title/onClick/grouping',
  exports: ['FitNotification', 'FitNotificationHost', 'useNotification'],
  docs: 'components/notification',
  examples: ['basic', 'position'],
  status: 'stable',
}
