import { closeAllNotifications, enqueueNotification } from './queue'
import type { FitNotificationParams, FitNotificationType, UseNotificationReturn } from './types'

// 快捷方法归一化：字符串简写补 type，对象简写覆盖 type
function withType(params: FitNotificationParams, type: FitNotificationType): FitNotificationParams {
  return typeof params === 'string' ? { content: params, type } : { ...params, type }
}

/**
 * 通知 API（ADR-005 第 3 节）：入队即返回句柄，渲染依赖显式挂载的 FitNotificationHost。
 * 无 createApp/动态 mount，可在任意 setup 或事件回调中调用。
 */
export function useNotification(): UseNotificationReturn {
  return {
    notification: (params) => enqueueNotification(params),
    success: (params) => enqueueNotification(withType(params, 'success')),
    warning: (params) => enqueueNotification(withType(params, 'warning')),
    info: (params) => enqueueNotification(withType(params, 'info')),
    danger: (params) => enqueueNotification(withType(params, 'danger')),
    closeAll: closeAllNotifications,
  }
}
