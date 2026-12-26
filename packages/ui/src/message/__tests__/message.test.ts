import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { mountVapor, type VaporMountResult } from '../../../../../internal/testing/src/mount'
import { FitConfigProvider } from '../../config-provider'
import FitMessage from '../message.vue'
import FitMessageHost from '../message-host.vue'
import { closeAllMessages, messageQueue } from '../queue'
import { useMessage } from '../use-message'

function hostRoot(): HTMLElement {
  const el = document.body.querySelector('.fit-message-host')
  expect(el).not.toBeNull()
  return el as HTMLElement
}

describe('FitMessage（单条展示）', () => {
  it('迁移①：content 渲染（旧 msg 字段破坏性更名为 content），root role=alert', () => {
    const h = mountVapor(FitMessage, { props: { content: '测试消息' } })
    const el = h.container.querySelector('.fit-message') as HTMLElement
    expect(el).not.toBeNull()
    expect(el.getAttribute('role')).toBe('alert')
    expect(el.textContent).toContain('测试消息')
    h.unmount()
  })

  it('迁移②：四类型修饰类（旧 default→info、warn→warning、error→danger）', async () => {
    const h = mountVapor(FitMessage, { props: { content: '消息' } })
    const el = h.container.querySelector('.fit-message') as HTMLElement
    expect(el.classList.contains('fit-message--info')).toBe(true)
    for (const type of ['success', 'warning', 'danger'] as const) {
      await h.setProps({ type })
      expect(el.classList.contains(`fit-message--${type}`)).toBe(true)
    }
    h.unmount()
  })

  it('迁移③④：showClose 控制关闭按钮，点击发出 close；默认无按钮', async () => {
    const h = mountVapor(FitMessage, { props: { content: '可关闭的消息' } })
    expect(h.container.querySelector('.fit-message__close')).toBeNull()
    await h.setProps({ showClose: true })
    const btn = h.container.querySelector('.fit-message__close') as HTMLButtonElement
    expect(btn).not.toBeNull()
    expect(btn.getAttribute('aria-label')).toBeTruthy()
    btn.click()
    expect(h.emitted().close).toHaveLength(1)
    h.unmount()
  })

  it('迁移⑧：默认插槽覆盖 content 文本', () => {
    const h = mountVapor(FitMessage, {
      props: { content: '属性内容' },
      slots: { default: '自定义消息内容' },
    })
    const el = h.container.querySelector('.fit-message') as HTMLElement
    expect(el.textContent).toContain('自定义消息内容')
    expect(el.textContent).not.toContain('属性内容')
    h.unmount()
  })

  it('count>1 渲染 grouping 计数徽标；count=1 不渲染', async () => {
    const h = mountVapor(FitMessage, { props: { content: '重复消息' } })
    expect(h.container.querySelector('.fit-message__count')).toBeNull()
    await h.setProps({ count: 3 })
    expect(h.container.querySelector('.fit-message__count')?.textContent).toContain('3')
    h.unmount()
  })
})

describe('FitMessageHost（队列宿主）', () => {
  const mounts: VaporMountResult[] = []

  function mountHost(options?: Parameters<typeof mountVapor>[1]): VaporMountResult {
    const h = mountVapor(FitMessageHost, options)
    mounts.push(h)
    return h
  }

  beforeEach(() => {
    closeAllMessages()
  })

  afterEach(() => {
    for (const h of mounts.splice(0)) h.unmount()
    closeAllMessages()
    vi.useRealTimers()
  })

  it('迁移⑦替代：入队渲染到 body（Teleport），z-index 由 nextZIndex 分配（≥2001，旧自定义 zIndex 移除）', async () => {
    mountHost()
    useMessage().message('入队消息')
    await nextTick()
    const root = hostRoot()
    expect(root.parentElement).toBe(document.body)
    expect(root.getAttribute('data-fit-theme')).toBe('light')
    expect(Number(root.style.zIndex)).toBeGreaterThanOrEqual(2001)
    expect(root.querySelector('.fit-message')?.textContent).toContain('入队消息')
  })

  it('迁移⑤：duration=1000 到时自动关闭（fake timers）', async () => {
    vi.useFakeTimers()
    mountHost()
    useMessage().message({ content: '自动关闭消息', duration: 1000 })
    await nextTick()
    expect(document.body.querySelector('.fit-message')).not.toBeNull()
    vi.advanceTimersByTime(999)
    await nextTick()
    expect(document.body.querySelector('.fit-message')).not.toBeNull()
    vi.advanceTimersByTime(1)
    await nextTick()
    expect(document.body.querySelector('.fit-message')).toBeNull()
    expect(messageQueue).toHaveLength(0)
  })

  it('迁移⑥替代：duration=0（旧 notime）不自动关闭且默认 showClose', async () => {
    vi.useFakeTimers()
    mountHost()
    useMessage().message({ content: '不自动关闭', duration: 0 })
    await nextTick()
    vi.advanceTimersByTime(60_000)
    await nextTick()
    const el = document.body.querySelector('.fit-message')
    expect(el).not.toBeNull()
    expect(el?.querySelector('.fit-message__close')).not.toBeNull()
  })

  it('grouping：合并计数递增且宿主重启计时器', async () => {
    vi.useFakeTimers()
    mountHost()
    const { message } = useMessage()
    message({ content: '重复', duration: 1000, grouping: true })
    await nextTick()
    vi.advanceTimersByTime(800)
    message({ content: '重复', duration: 1000, grouping: true })
    await nextTick()
    expect(document.body.querySelectorAll('.fit-message')).toHaveLength(1)
    expect(document.body.querySelector('.fit-message__count')?.textContent).toContain('2')
    // 计时器已重启：距首次入队 1600ms 仍在，距重入队 1000ms 才关闭
    vi.advanceTimersByTime(800)
    await nextTick()
    expect(document.body.querySelector('.fit-message')).not.toBeNull()
    vi.advanceTimersByTime(200)
    await nextTick()
    expect(document.body.querySelector('.fit-message')).toBeNull()
  })

  it('句柄 close 与 closeAll：队列与 DOM 同步清空', async () => {
    mountHost()
    const { message, closeAll } = useMessage()
    const handle = message('甲')
    message('乙')
    await nextTick()
    expect(document.body.querySelectorAll('.fit-message')).toHaveLength(2)
    handle.close()
    await nextTick()
    expect(document.body.querySelectorAll('.fit-message')).toHaveLength(1)
    expect(document.body.querySelector('.fit-message')?.textContent).toContain('乙')
    closeAll()
    await nextTick()
    expect(document.body.querySelector('.fit-message')).toBeNull()
    expect(messageQueue).toHaveLength(0)
  })

  it('快捷方法：success/warning/info/danger 类型入队（旧 error/warn 更名）', async () => {
    mountHost()
    const api = useMessage()
    api.success('成功')
    api.warning('警告')
    api.info('提示')
    api.danger('危险')
    await nextTick()
    for (const type of ['success', 'warning', 'info', 'danger'] as const) {
      expect(document.body.querySelector(`.fit-message--${type}`)).not.toBeNull()
    }
  })

  it('点击关闭按钮：移除队列项并触发 onClose', async () => {
    mountHost()
    const onClose = vi.fn()
    useMessage().message({ content: '可关闭', duration: 0, onClose })
    await nextTick()
    const btn = document.body.querySelector('.fit-message__close') as HTMLButtonElement
    btn.click()
    await nextTick()
    expect(document.body.querySelector('.fit-message')).toBeNull()
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('宿主卸载清理全部计时器：卸载后到时不再关闭队列项', async () => {
    vi.useFakeTimers()
    const h = mountHost()
    useMessage().message({ content: '计时中', duration: 1000 })
    await nextTick()
    // 显式卸载后从 mounts 移除，避免 afterEach 对同一 app 二次 unmount（Vapor 运行时不容忍）
    mounts.splice(mounts.indexOf(h), 1)
    h.unmount()
    vi.advanceTimersByTime(5000)
    await nextTick()
    // 计时器归宿主：卸载即清理，队列数据不受影响
    expect(messageQueue).toHaveLength(1)
    expect(document.body.querySelector('.fit-message-host')).toBeNull()
  })

  it('暗色继承：置于 FitConfigProvider 子树内时宿主根 data-fit-theme=dark', async () => {
    const h = mountVapor(FitConfigProvider, {
      props: { theme: 'dark' },
      slots: { default: FitMessageHost },
    })
    mounts.push(h)
    useMessage().message('暗色消息')
    await nextTick()
    expect(hostRoot().getAttribute('data-fit-theme')).toBe('dark')
  })
})
