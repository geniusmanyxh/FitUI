import { closeAllMessages, enqueueMessage } from './queue'
import type { FitMessageParams, FitMessageType, UseMessageReturn } from './types'

// 快捷方法归一化：字符串简写补 type，对象简写覆盖 type
function withType(params: FitMessageParams, type: FitMessageType): FitMessageParams {
  return typeof params === 'string' ? { content: params, type } : { ...params, type }
}

/**
 * 消息 API（ADR-005 第 3 节）：入队即返回句柄，渲染依赖显式挂载的 FitMessageHost。
 * 无 createApp/动态 mount，可在任意 setup 或事件回调中调用。
 */
export function useMessage(): UseMessageReturn {
  return {
    message: (params) => enqueueMessage(params),
    success: (params) => enqueueMessage(withType(params, 'success')),
    warning: (params) => enqueueMessage(withType(params, 'warning')),
    info: (params) => enqueueMessage(withType(params, 'info')),
    danger: (params) => enqueueMessage(withType(params, 'danger')),
    closeAll: closeAllMessages,
  }
}
