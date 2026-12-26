import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  closeAllNotifications,
  closeNotification,
  enqueueNotification,
  notificationQueue,
} from '../queue'

// 队列纯单测（ADR-005 第 3 节）：不挂组件，验证纯数据入队/合并/关闭语义。
describe('notification/queue', () => {
  afterEach(() => {
    closeAllNotifications()
  })

  it('入队默认值：type=info、duration=4500、showClose=true、position=top-right、count=1', () => {
    enqueueNotification('通知内容')
    expect(notificationQueue).toHaveLength(1)
    const item = notificationQueue[0]!
    expect(item.content).toBe('通知内容')
    expect(item.type).toBe('info')
    expect(item.duration).toBe(4500)
    expect(item.showClose).toBe(true)
    expect(item.position).toBe('top-right')
    expect(item.count).toBe(1)
  })

  it('title/position/onClick/onClose 透传；字符串简写等价 content', () => {
    const onClick = vi.fn()
    const onClose = vi.fn()
    enqueueNotification({
      content: '内容',
      title: '标题',
      position: 'bottom-left',
      onClick,
      onClose,
    })
    const item = notificationQueue[0]!
    expect(item.title).toBe('标题')
    expect(item.position).toBe('bottom-left')
    expect(item.onClick).toBe(onClick)
    expect(item.onClose).toBe(onClose)
  })

  it('grouping：type+content+title+position 全等才合并计数', () => {
    const base = { content: '重复', title: '标题', grouping: true } as const
    enqueueNotification(base)
    enqueueNotification(base)
    expect(notificationQueue).toHaveLength(1)
    expect(notificationQueue[0]!.count).toBe(2)
    // title / position / type 任一不同均不合并
    enqueueNotification({ ...base, title: '另一标题' })
    enqueueNotification({ ...base, position: 'top-left' })
    enqueueNotification({ ...base, type: 'danger' })
    expect(notificationQueue).toHaveLength(4)
  })

  it('句柄 close：移除队列项并触发 onClose 一次；重复 close 幂等', () => {
    const onClose = vi.fn()
    const handle = enqueueNotification({ content: '可关闭', onClose })
    handle.close()
    expect(notificationQueue).toHaveLength(0)
    expect(onClose).toHaveBeenCalledTimes(1)
    handle.close()
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('closeNotification(id)：按 id 移除；未知 id 无副作用', () => {
    const onClose = vi.fn()
    enqueueNotification({ content: '甲', onClose })
    const id = notificationQueue[0]!.id
    closeNotification(id)
    expect(notificationQueue).toHaveLength(0)
    expect(onClose).toHaveBeenCalledTimes(1)
    closeNotification(id)
    closeNotification(-1)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('closeAll：清空队列且逐条触发 onClose', () => {
    const onCloseA = vi.fn()
    const onCloseB = vi.fn()
    enqueueNotification({ content: '甲', onClose: onCloseA })
    enqueueNotification({ content: '乙', onClose: onCloseB })
    closeAllNotifications()
    expect(notificationQueue).toHaveLength(0)
    expect(onCloseA).toHaveBeenCalledTimes(1)
    expect(onCloseB).toHaveBeenCalledTimes(1)
  })

  it('id 单调递增且互不相同', () => {
    enqueueNotification('甲')
    enqueueNotification('乙')
    expect(notificationQueue[1]!.id).toBeGreaterThan(notificationQueue[0]!.id)
  })
})
