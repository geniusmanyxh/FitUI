/**
 * FitNotification — 通知：模块级响应式队列 + useNotification() + 显式挂载 FitNotificationHost。
 * 四象限独立堆叠；宿主须置于 FitConfigProvider 子树内以继承主题/品牌色（ADR-005 第 3 节）。
 */
import './style/index.css'

export { default as FitNotification } from './notification.vue'
export { default as FitNotificationHost } from './notification-host.vue'
export { useNotification } from './use-notification'
export {
  closeAllNotifications,
  closeNotification,
  enqueueNotification,
  notificationQueue,
} from './queue'
export type {
  FitNotificationHandle,
  FitNotificationItem,
  FitNotificationOptions,
  FitNotificationParams,
  FitNotificationPosition,
  FitNotificationProps,
  FitNotificationType,
  UseNotificationReturn,
} from './types'
