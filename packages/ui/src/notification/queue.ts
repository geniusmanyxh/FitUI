import { reactive } from 'vue'
import type { FitNotificationHandle, FitNotificationItem, FitNotificationParams } from './types'

/**
 * 模块级响应式队列（ADR-005 第 3 节冻结契约）：纯数据项，不含 DOM/计时器。
 * 渲染归 FitNotificationHost（显式挂载），计时器归宿主生命周期。
 */
export const notificationQueue = reactive<FitNotificationItem[]>([])

let seed = 0

/** 入队一条通知；grouping 开启时同 type+content+title+position 合并计数递增。 */
export function enqueueNotification(params: FitNotificationParams): FitNotificationHandle {
  const options = typeof params === 'string' ? { content: params } : params
  const type = options.type ?? 'info'
  const duration = options.duration ?? 4500
  const position = options.position ?? 'top-right'

  if (options.grouping) {
    const existing = notificationQueue.find(
      (item) =>
        item.type === type &&
        item.content === options.content &&
        item.title === options.title &&
        item.position === position,
    )
    if (existing) {
      existing.count += 1
      return { close: () => closeNotification(existing.id) }
    }
  }

  const item: FitNotificationItem = {
    id: ++seed,
    type,
    content: options.content,
    title: options.title,
    duration,
    showClose: options.showClose ?? true,
    position,
    count: 1,
    onClick: options.onClick,
    onClose: options.onClose,
  }
  notificationQueue.push(item)
  return { close: () => closeNotification(item.id) }
}

/** 按 id 关闭：移除队列项并触发 onClose 恰好一次；未知 id / 重复调用幂等。 */
export function closeNotification(id: number): void {
  const index = notificationQueue.findIndex((item) => item.id === id)
  if (index === -1) return
  const [item] = notificationQueue.splice(index, 1)
  item?.onClose?.()
}

/** 清空队列（四象限全部），逐条触发 onClose。 */
export function closeAllNotifications(): void {
  // id 快照：closeNotification 会 splice 原数组，避免迭代中变异
  const ids = notificationQueue.map((item) => item.id)
  for (const id of ids) closeNotification(id)
}
