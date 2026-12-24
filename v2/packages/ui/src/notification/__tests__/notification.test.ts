import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { mountVapor, type VaporMountResult } from '../../../../../internal/testing/src/mount'
import { FitConfigProvider } from '../../config-provider'
import FitNotification from '../notification.vue'
import FitNotificationHost from '../notification-host.vue'
import { closeAllNotifications, notificationQueue } from '../queue'
import { useNotification } from '../use-notification'

function hostRoot(): HTMLElement {
  const el = document.body.querySelector('.fit-notification-host')
  expect(el).not.toBeNull()
  return el as HTMLElement
}

function corner(position: string): HTMLElement {
  const el = document.body.querySelector(`.fit-notification-host__corner--${position}`)
  expect(el).not.toBeNull()
  return el as HTMLElement
}

describe('FitNotification（单条展示）', () => {
  it('迁移①③：title + content 渲染（旧 message 字段破坏性更名为 content）', () => {
    const h = mountVapor(FitNotification, { props: { title: '标题', content: '消息内容' } })
    expect(h.container.querySelector('.fit-notification__title')?.textContent).toContain('标题')
    expect(h.container.querySelector('.fit-notification__content')?.textContent).toContain(
      '消息内容',
    )
    h.unmount()
  })

  it('迁移②：类型修饰类（旧 error 破坏性更名为 danger）', async () => {
    const h = mountVapor(FitNotification, { props: { content: '成功', type: 'success' } })
    const el = h.container.querySelector('.fit-notification') as HTMLElement
    expect(el.classList.contains('fit-notification--success')).toBe(true)
    await h.setProps({ type: 'danger' })
    expect(el.classList.contains('fit-notification--danger')).toBe(true)
    await h.setProps({ type: 'warning' })
    expect(el.classList.contains('fit-notification--warning')).toBe(true)
    await h.setProps({ type: 'info' })
    expect(el.classList.contains('fit-notification--info')).toBe(true)
    h.unmount()
  })

  it('迁移⑤：showClose 默认 true 渲染关闭按钮；false 不渲染', async () => {
    const h = mountVapor(FitNotification, { props: { content: '消息' } })
    const btn = h.container.querySelector('.fit-notification__close') as HTMLButtonElement
    expect(btn).not.toBeNull()
    expect(btn.getAttribute('aria-label')).toBeTruthy()
    await h.setProps({ showClose: false })
    expect(h.container.querySelector('.fit-notification__close')).toBeNull()
    h.unmount()
  })

  it('迁移⑥：点击关闭按钮发出 close', () => {
    const h = mountVapor(FitNotification, { props: { content: '消息' } })
    const btn = h.container.querySelector('.fit-notification__close') as HTMLButtonElement
    btn.click()
    expect(h.emitted().close).toHaveLength(1)
    h.unmount()
  })

  it('无 title 不渲染标题区；默认插槽覆盖 content', () => {
    const plain = mountVapor(FitNotification, { props: { content: '消息' } })
    expect(plain.container.querySelector('.fit-notification__title')).toBeNull()
    plain.unmount()

    const h = mountVapor(FitNotification, {
      props: { content: '属性内容' },
      slots: { default: '自定义内容' },
    })
    const content = h.container.querySelector('.fit-notification__content')
    expect(content?.textContent).toContain('自定义内容')
    expect(content?.textContent).not.toContain('属性内容')
    h.unmount()
  })
})

describe('FitNotificationHost（队列宿主）', () => {
  const mounts: VaporMountResult[] = []

  function mountHost(options?: Parameters<typeof mountVapor>[1]): VaporMountResult {
    const h = mountVapor(FitNotificationHost, options)
    mounts.push(h)
    return h
  }

  beforeEach(() => {
    closeAllNotifications()
  })

  afterEach(() => {
    for (const h of mounts.splice(0)) h.unmount()
    closeAllNotifications()
    vi.useRealTimers()
  })

  it('四角容器恒渲染（persistent live region）：aria-live=polite + Teleport body + nextZIndex', async () => {
    mountHost()
    await nextTick()
    const root = hostRoot()
    expect(root.parentElement).toBe(document.body)
    expect(root.getAttribute('data-fit-theme')).toBe('light')
    expect(Number(root.style.zIndex)).toBeGreaterThanOrEqual(2001)
    for (const position of ['top-right', 'top-left', 'bottom-right', 'bottom-left']) {
      expect(corner(position).getAttribute('aria-live')).toBe('polite')
      expect(corner(position).querySelector('.fit-notification')).toBeNull()
    }
  })

  it('迁移④替代：position 落入对应象限，四象限独立堆叠', async () => {
    mountHost()
    const { notification } = useNotification()
    notification({ content: '右上', position: 'top-right' })
    notification({ content: '左上', position: 'top-left' })
    notification({ content: '右下', position: 'bottom-right' })
    notification({ content: '左下', position: 'bottom-left' })
    notification({ content: '右上第二条', position: 'top-right' })
    await nextTick()
    expect(corner('top-right').querySelectorAll('.fit-notification')).toHaveLength(2)
    expect(corner('top-left').textContent).toContain('左上')
    expect(corner('bottom-right').textContent).toContain('右下')
    expect(corner('bottom-left').textContent).toContain('左下')
    expect(corner('top-left').querySelectorAll('.fit-notification')).toHaveLength(1)
  })

  it('duration=4500 到时自动关闭（fake timers）；duration=0 常驻', async () => {
    vi.useFakeTimers()
    mountHost()
    const { notification } = useNotification()
    notification({ content: '自动关闭' })
    notification({ content: '常驻', duration: 0 })
    await nextTick()
    vi.advanceTimersByTime(4499)
    await nextTick()
    expect(document.body.querySelectorAll('.fit-notification')).toHaveLength(2)
    vi.advanceTimersByTime(1)
    await nextTick()
    expect(document.body.querySelectorAll('.fit-notification')).toHaveLength(1)
    expect(document.body.querySelector('.fit-notification')?.textContent).toContain('常驻')
    vi.advanceTimersByTime(60_000)
    await nextTick()
    expect(document.body.querySelectorAll('.fit-notification')).toHaveLength(1)
  })

  it('onClick：点击条目触发；点击关闭按钮不触发 onClick 且触发 onClose', async () => {
    mountHost()
    const onClick = vi.fn()
    const onClose = vi.fn()
    useNotification().notification({ content: '可点击', duration: 0, onClick, onClose })
    await nextTick()
    const item = document.body.querySelector('.fit-notification') as HTMLElement
    item.click()
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(onClose).not.toHaveBeenCalled()
    const btn = item.querySelector('.fit-notification__close') as HTMLButtonElement
    btn.click()
    await nextTick()
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(document.body.querySelector('.fit-notification')).toBeNull()
  })

  it('grouping：同象限同内容合并计数；closeAll 清空四角', async () => {
    mountHost()
    const { notification, closeAll } = useNotification()
    notification({ content: '重复', grouping: true })
    notification({ content: '重复', grouping: true })
    notification({ content: '重复', grouping: true, position: 'bottom-right' })
    await nextTick()
    expect(document.body.querySelectorAll('.fit-notification')).toHaveLength(2)
    expect(corner('top-right').querySelector('.fit-notification__count')?.textContent).toContain(
      '2',
    )
    closeAll()
    await nextTick()
    expect(document.body.querySelector('.fit-notification')).toBeNull()
    expect(notificationQueue).toHaveLength(0)
  })

  it('快捷方法：success/warning/info/danger 类型入队', async () => {
    mountHost()
    const api = useNotification()
    api.success('成功')
    api.warning('警告')
    api.info('提示')
    api.danger('危险')
    await nextTick()
    for (const type of ['success', 'warning', 'info', 'danger'] as const) {
      expect(document.body.querySelector(`.fit-notification--${type}`)).not.toBeNull()
    }
  })

  it('宿主卸载清理全部计时器：卸载后到时不再关闭队列项', async () => {
    vi.useFakeTimers()
    const h = mountHost()
    useNotification().notification({ content: '计时中', duration: 1000 })
    await nextTick()
    // 显式卸载后从 mounts 移除，避免 afterEach 对同一 app 二次 unmount（Vapor 运行时不容忍）
    mounts.splice(mounts.indexOf(h), 1)
    h.unmount()
    vi.advanceTimersByTime(10_000)
    await nextTick()
    expect(notificationQueue).toHaveLength(1)
    expect(document.body.querySelector('.fit-notification-host')).toBeNull()
  })

  it('暗色继承：置于 FitConfigProvider 子树内时宿主根 data-fit-theme=dark', async () => {
    const h = mountVapor(FitConfigProvider, {
      props: { theme: 'dark' },
      slots: { default: FitNotificationHost },
    })
    mounts.push(h)
    useNotification().notification('暗色通知')
    await nextTick()
    expect(hostRoot().getAttribute('data-fit-theme')).toBe('dark')
  })
})
