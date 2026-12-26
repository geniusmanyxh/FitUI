import { afterEach, describe, expect, it, vi } from 'vitest'
import { closeAllMessages, closeMessage, enqueueMessage, messageQueue } from '../queue'

// 队列纯单测（ADR-005 第 3 节）：不挂组件，验证纯数据入队/合并/关闭语义。
describe('message/queue', () => {
  afterEach(() => {
    closeAllMessages()
  })

  it('入队默认值：type=info、duration=3000、showClose=false、count=1；字符串简写', () => {
    const handle = enqueueMessage('测试消息')
    expect(messageQueue).toHaveLength(1)
    const item = messageQueue[0]!
    expect(item.content).toBe('测试消息')
    expect(item.type).toBe('info')
    expect(item.duration).toBe(3000)
    expect(item.showClose).toBe(false)
    expect(item.count).toBe(1)
    expect(typeof item.id).toBe('number')
    handle.close()
    expect(messageQueue).toHaveLength(0)
  })

  it('duration=0（旧 notime 的替代）默认 showClose=true；显式 showClose 优先', () => {
    enqueueMessage({ content: '常驻', duration: 0 })
    expect(messageQueue[0]!.showClose).toBe(true)
    enqueueMessage({ content: '常驻但无关闭钮', duration: 0, showClose: false })
    expect(messageQueue[1]!.showClose).toBe(false)
    enqueueMessage({ content: '短驻可关', showClose: true })
    expect(messageQueue[2]!.showClose).toBe(true)
  })

  it('grouping：type+content 相等合并计数递增，不新增队列项', () => {
    enqueueMessage({ content: '重复', type: 'warning', grouping: true })
    enqueueMessage({ content: '重复', type: 'warning', grouping: true })
    enqueueMessage({ content: '重复', type: 'warning', grouping: true })
    expect(messageQueue).toHaveLength(1)
    expect(messageQueue[0]!.count).toBe(3)
  })

  it('grouping：type 或 content 不同不合并；未开启 grouping 不合并', () => {
    enqueueMessage({ content: '重复', type: 'warning', grouping: true })
    enqueueMessage({ content: '重复', type: 'danger', grouping: true })
    enqueueMessage({ content: '不同内容', type: 'warning', grouping: true })
    enqueueMessage({ content: '重复', type: 'warning' })
    expect(messageQueue).toHaveLength(4)
    expect(messageQueue.every((item) => item.count === 1)).toBe(true)
  })

  it('句柄 close：移除队列项并触发 onClose 一次；重复 close 幂等', () => {
    const onClose = vi.fn()
    const handle = enqueueMessage({ content: '可关闭', onClose })
    handle.close()
    expect(messageQueue).toHaveLength(0)
    expect(onClose).toHaveBeenCalledTimes(1)
    handle.close()
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('grouping 合并后任一句柄 close 关闭合并项', () => {
    const first = enqueueMessage({ content: '重复', grouping: true })
    enqueueMessage({ content: '重复', grouping: true })
    first.close()
    expect(messageQueue).toHaveLength(0)
  })

  it('closeMessage(id)：按 id 移除并触发 onClose；未知 id 无副作用', () => {
    const onClose = vi.fn()
    enqueueMessage({ content: '甲', onClose })
    const id = messageQueue[0]!.id
    closeMessage(id)
    expect(messageQueue).toHaveLength(0)
    expect(onClose).toHaveBeenCalledTimes(1)
    closeMessage(id)
    closeMessage(-1)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('closeAll：清空队列且逐条触发 onClose', () => {
    const onCloseA = vi.fn()
    const onCloseB = vi.fn()
    enqueueMessage({ content: '甲', onClose: onCloseA })
    enqueueMessage({ content: '乙', onClose: onCloseB })
    closeAllMessages()
    expect(messageQueue).toHaveLength(0)
    expect(onCloseA).toHaveBeenCalledTimes(1)
    expect(onCloseB).toHaveBeenCalledTimes(1)
  })

  it('id 单调递增且互不相同', () => {
    enqueueMessage('甲')
    enqueueMessage('乙')
    expect(messageQueue[1]!.id).toBeGreaterThan(messageQueue[0]!.id)
  })
})
