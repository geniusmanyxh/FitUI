import { reactive } from 'vue'
import type { FitMessageHandle, FitMessageItem, FitMessageParams } from './types'

/**
 * 模块级响应式队列（ADR-005 第 3 节冻结契约）：纯数据项，不含 DOM/计时器。
 * 渲染归 FitMessageHost（显式挂载），计时器归宿主生命周期。
 */
export const messageQueue = reactive<FitMessageItem[]>([])

let seed = 0

/** 入队一条消息；grouping 开启时同 type+content 合并计数递增并返回同 id 句柄。 */
export function enqueueMessage(params: FitMessageParams): FitMessageHandle {
  const options = typeof params === 'string' ? { content: params } : params
  const type = options.type ?? 'info'
  const duration = options.duration ?? 3000

  if (options.grouping) {
    const existing = messageQueue.find(
      (item) => item.type === type && item.content === options.content,
    )
    if (existing) {
      existing.count += 1
      return { close: () => closeMessage(existing.id) }
    }
  }

  const item: FitMessageItem = {
    id: ++seed,
    type,
    content: options.content,
    duration,
    showClose: options.showClose ?? duration === 0,
    count: 1,
    onClose: options.onClose,
  }
  messageQueue.push(item)
  return { close: () => closeMessage(item.id) }
}

/** 按 id 关闭：移除队列项并触发 onClose 恰好一次；未知 id / 重复调用幂等。 */
export function closeMessage(id: number): void {
  const index = messageQueue.findIndex((item) => item.id === id)
  if (index === -1) return
  const [item] = messageQueue.splice(index, 1)
  item?.onClose?.()
}

/** 清空队列，逐条触发 onClose。 */
export function closeAllMessages(): void {
  // id 快照：closeMessage 会 splice 原数组，避免迭代中变异
  const ids = messageQueue.map((item) => item.id)
  for (const id of ids) closeMessage(id)
}
