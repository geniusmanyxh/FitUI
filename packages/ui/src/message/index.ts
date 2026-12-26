/**
 * FitMessage — 消息：模块级响应式队列 + useMessage() + 显式挂载 FitMessageHost。
 * 宿主须置于 FitConfigProvider 子树内以继承主题/品牌色（ADR-005 第 3 节）。
 */
import './style/index.css'

export { default as FitMessage } from './message.vue'
export { default as FitMessageHost } from './message-host.vue'
export { useMessage } from './use-message'
export { closeAllMessages, closeMessage, enqueueMessage, messageQueue } from './queue'
export type {
  FitMessageHandle,
  FitMessageItem,
  FitMessageOptions,
  FitMessageParams,
  FitMessageProps,
  FitMessageType,
  UseMessageReturn,
} from './types'
