import { computed, createComponent, type Block, type VaporComponent } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CONFIG_CONTEXT_KEY, type FitConfigContext } from '@fit-internal/composables'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import { FitAiConfigProvider } from '../../locale'
import FitAiActions from '../actions.vue'
import type { FitAiActionItem } from '../types'

const originalClipboard = Object.getOwnPropertyDescriptor(window.navigator, 'clipboard')

function mockClipboard(value: unknown) {
  Object.defineProperty(window.navigator, 'clipboard', { configurable: true, value })
}

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  if (originalClipboard) {
    Object.defineProperty(window.navigator, 'clipboard', originalClipboard)
  } else {
    Reflect.deleteProperty(window.navigator, 'clipboard')
  }
})

function root(container: HTMLElement): HTMLElement {
  const el = container.querySelector('.fit-ai-actions')
  expect(el).not.toBeNull()
  return el as HTMLElement
}

function button(container: HTMLElement, selector: string): HTMLButtonElement {
  const el = container.querySelector<HTMLButtonElement>(selector)
  expect(el, selector).not.toBeNull()
  return el as HTMLButtonElement
}

function buttons(container: HTMLElement): HTMLButtonElement[] {
  return [...container.querySelectorAll<HTMLButtonElement>('.fit-ai-actions__button')]
}

function status(container: HTMLElement): HTMLElement {
  const el = container.querySelector<HTMLElement>('.fit-ai-actions__status')
  expect(el).not.toBeNull()
  return el as HTMLElement
}

function fireClick(el: Element) {
  el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
}

async function flush(h: { rerender: () => Promise<void> }) {
  await Promise.resolve()
  await Promise.resolve()
  await h.rerender()
}

function configContext(size: 'sm' | 'md' | 'lg'): FitConfigContext {
  return {
    size: computed(() => size),
    locale: computed(() => 'zh-CN'),
    primaryColor: computed(() => undefined),
    resolvedTheme: computed(() => 'light' as const),
    teleportProps: computed(() => ({ 'data-fit-theme': 'light' as const })),
  }
}

function mountWithLocale(
  Component: VaporComponent,
  props: Record<string, unknown>,
  locale: 'zh-CN' | 'en-US' = 'en-US',
) {
  const rawProps = Object.fromEntries(
    Object.entries(props).map(([key, value]) => [key, () => value]),
  )
  return mountVapor(FitAiConfigProvider, {
    props: { locale },
    slots: { default: () => createComponent(Component, rawProps, null, true) },
  })
}

describe('FitAiActions', () => {
  it('默认渲染：md 尺寸、role=group、复制/重试/赞/踩按钮与 live region', () => {
    const h = mountVapor(FitAiActions, { props: { content: '回答内容' } })
    const el = root(h.container)
    expect(el.getAttribute('role')).toBe('group')
    expect(el.getAttribute('aria-label')).toBe('消息操作')
    expect(el.classList.contains('fit-ai-actions--md')).toBe(true)
    const list = buttons(h.container)
    expect(list).toHaveLength(4)
    expect(list.map((item) => item.getAttribute('aria-label'))).toEqual([
      '复制',
      '重试',
      '赞',
      '踩',
    ])
    expect(list.every((item) => item.type === 'button')).toBe(true)
    expect(button(h.container, '.fit-ai-actions__button--like').getAttribute('aria-pressed')).toBe(
      'false',
    )
    expect(
      button(h.container, '.fit-ai-actions__button--dislike').getAttribute('aria-pressed'),
    ).toBe('false')
    expect(status(h.container).getAttribute('role')).toBe('status')
    expect(status(h.container).getAttribute('aria-live')).toBe('polite')
    expect(status(h.container).textContent).toBe('')
    h.unmount()
  })

  it('copyable/retryable/feedbackable=false 分别隐藏对应按钮', () => {
    const h = mountVapor(FitAiActions, {
      props: { content: '内容', copyable: false, retryable: false, feedbackable: false },
    })
    expect(buttons(h.container)).toHaveLength(0)
    expect(root(h.container)).not.toBeNull()
    h.unmount()

    const noCopy = mountVapor(FitAiActions, { props: { content: '内容', copyable: false } })
    expect(noCopy.container.querySelector('.fit-ai-actions__button--copy')).toBeNull()
    expect(buttons(noCopy.container)).toHaveLength(3)
    noCopy.unmount()

    const noRetry = mountVapor(FitAiActions, { props: { content: '内容', retryable: false } })
    expect(noRetry.container.querySelector('.fit-ai-actions__button--retry')).toBeNull()
    expect(buttons(noRetry.container)).toHaveLength(3)
    noRetry.unmount()

    const noFeedback = mountVapor(FitAiActions, {
      props: { content: '内容', feedbackable: false },
    })
    expect(noFeedback.container.querySelector('.fit-ai-actions__button--like')).toBeNull()
    expect(noFeedback.container.querySelector('.fit-ai-actions__button--dislike')).toBeNull()
    expect(buttons(noFeedback.container)).toHaveLength(2)
    noFeedback.unmount()
  })

  it('content 为空/未提供/纯空白时隐藏复制按钮；有内容时保留原始空白复制', async () => {
    for (const content of [undefined, '', '   ']) {
      const h = mountVapor(FitAiActions, { props: content === undefined ? {} : { content } })
      expect(h.container.querySelector('.fit-ai-actions__button--copy')).toBeNull()
      h.unmount()
    }
    const writeText = vi.fn().mockResolvedValue(undefined)
    mockClipboard({ writeText })
    const h = mountVapor(FitAiActions, { props: { content: '  你好  ' } })
    button(h.container, '.fit-ai-actions__button--copy').click()
    await flush(h)
    expect(writeText).toHaveBeenCalledWith('  你好  ')
    expect(h.emitted().copy).toEqual([[{ text: '  你好  ', ok: true }]])
    h.unmount()
  })

  it('复制成功：emit copy ok=true、短暂显示已复制并在 1800ms 后恢复', async () => {
    vi.useFakeTimers()
    const writeText = vi.fn().mockResolvedValue(undefined)
    mockClipboard({ writeText })
    const h = mountVapor(FitAiActions, { props: { content: '复制文本' } })
    const copy = button(h.container, '.fit-ai-actions__button--copy')
    copy.click()
    await vi.advanceTimersByTimeAsync(0)
    await h.rerender()
    expect(writeText).toHaveBeenCalledWith('复制文本')
    expect(h.emitted().copy).toEqual([[{ text: '复制文本', ok: true }]])
    expect(copy.classList.contains('is-copied')).toBe(true)
    expect(status(h.container).textContent).toBe('已复制')
    expect(vi.getTimerCount()).toBe(1)
    await vi.advanceTimersByTimeAsync(1799)
    await h.rerender()
    expect(status(h.container).textContent).toBe('已复制')
    await vi.advanceTimersByTimeAsync(1)
    await h.rerender()
    expect(status(h.container).textContent).toBe('')
    expect(copy.classList.contains('is-copied')).toBe(false)
    expect(vi.getTimerCount()).toBe(0)
    h.unmount()
  })

  it('复制失败：writeText 拒绝时 emit copy ok=false 且显示复制失败，不抛错', async () => {
    vi.useFakeTimers()
    const writeText = vi.fn().mockRejectedValue(new Error('denied'))
    mockClipboard({ writeText })
    const h = mountVapor(FitAiActions, { props: { content: '失败文本' } })
    const copy = button(h.container, '.fit-ai-actions__button--copy')
    expect(() => copy.click()).not.toThrow()
    await vi.advanceTimersByTimeAsync(0)
    await h.rerender()
    expect(h.emitted().copy).toEqual([[{ text: '失败文本', ok: false }]])
    expect(copy.classList.contains('is-copy-failed')).toBe(true)
    expect(status(h.container).textContent).toBe('复制失败')
    await vi.advanceTimersByTimeAsync(1800)
    await h.rerender()
    expect(status(h.container).textContent).toBe('')
    expect(copy.classList.contains('is-copy-failed')).toBe(false)
    h.unmount()
  })

  it('剪贴板不可用（undefined 或无 writeText）：emit copy ok=false 不抛错', async () => {
    mockClipboard(undefined)
    const h1 = mountVapor(FitAiActions, { props: { content: '文本' } })
    expect(() => button(h1.container, '.fit-ai-actions__button--copy').click()).not.toThrow()
    await flush(h1)
    expect(h1.emitted().copy).toEqual([[{ text: '文本', ok: false }]])
    expect(status(h1.container).textContent).toBe('复制失败')
    h1.unmount()

    mockClipboard({})
    const h2 = mountVapor(FitAiActions, { props: { content: '文本' } })
    expect(() => button(h2.container, '.fit-ai-actions__button--copy').click()).not.toThrow()
    await flush(h2)
    expect(h2.emitted().copy).toEqual([[{ text: '文本', ok: false }]])
    h2.unmount()
  })

  it('重复点击清理并重置计时器', async () => {
    vi.useFakeTimers()
    const writeText = vi.fn().mockResolvedValue(undefined)
    mockClipboard({ writeText })
    const h = mountVapor(FitAiActions, { props: { content: '重复复制' } })
    const copy = button(h.container, '.fit-ai-actions__button--copy')
    copy.click()
    await vi.advanceTimersByTimeAsync(0)
    await h.rerender()
    expect(status(h.container).textContent).toBe('已复制')
    await vi.advanceTimersByTimeAsync(1000)
    copy.click()
    await vi.advanceTimersByTimeAsync(0)
    await h.rerender()
    expect(vi.getTimerCount()).toBe(1)
    await vi.advanceTimersByTimeAsync(1000)
    await h.rerender()
    expect(status(h.container).textContent).toBe('已复制')
    await vi.advanceTimersByTimeAsync(800)
    await h.rerender()
    expect(status(h.container).textContent).toBe('')
    expect(writeText).toHaveBeenCalledTimes(2)
    expect(h.emitted().copy).toHaveLength(2)
    h.unmount()
  })

  it('卸载清理计时器：计时中卸载后计时器归零', async () => {
    vi.useFakeTimers()
    mockClipboard({ writeText: vi.fn().mockResolvedValue(undefined) })
    const h = mountVapor(FitAiActions, { props: { content: '卸载' } })
    button(h.container, '.fit-ai-actions__button--copy').click()
    await vi.advanceTimersByTimeAsync(0)
    await h.rerender()
    expect(vi.getTimerCount()).toBe(1)
    h.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('卸载后异步复制结果不再 emit 或更新状态', async () => {
    vi.useFakeTimers()
    let resolveWrite!: () => void
    const pending = new Promise<void>((resolve) => {
      resolveWrite = resolve
    })
    mockClipboard({ writeText: () => pending })
    const h = mountVapor(FitAiActions, { props: { content: '异步卸载' } })
    button(h.container, '.fit-ai-actions__button--copy').click()
    h.unmount()
    resolveWrite()
    await vi.advanceTimersByTimeAsync(0)
    expect(h.emitted().copy).toBeUndefined()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('retry：点击 emit retry，disabled 时不触发', () => {
    const h = mountVapor(FitAiActions, { props: { content: '内容' } })
    button(h.container, '.fit-ai-actions__button--retry').click()
    expect(h.emitted().retry).toEqual([[]])
    h.unmount()

    const disabled = mountVapor(FitAiActions, { props: { content: '内容', disabled: true } })
    const retry = button(disabled.container, '.fit-ai-actions__button--retry')
    expect(retry.disabled).toBe(true)
    fireClick(retry)
    expect(disabled.emitted().retry).toBeUndefined()
    disabled.unmount()
  })

  it('feedback：点击选中/切换/取消，同时 emit feedback 与 update:feedback（v-model:feedback）', async () => {
    const h = mountVapor(FitAiActions, { props: { content: '内容', feedback: null } })
    const like = button(h.container, '.fit-ai-actions__button--like')
    const dislike = button(h.container, '.fit-ai-actions__button--dislike')
    like.click()
    expect(h.emitted().feedback).toEqual([['up']])
    expect(h.emitted()['update:feedback']).toEqual([['up']])
    await h.setProps({ feedback: 'up' })
    expect(like.getAttribute('aria-pressed')).toBe('true')
    expect(dislike.getAttribute('aria-pressed')).toBe('false')
    expect(like.classList.contains('is-active')).toBe(true)
    // 再次点击当前已选反馈：取消并 emit null
    like.click()
    expect(h.emitted().feedback).toEqual([['up'], [null]])
    expect(h.emitted()['update:feedback']).toEqual([['up'], [null]])
    await h.setProps({ feedback: 'down' })
    expect(like.getAttribute('aria-pressed')).toBe('false')
    expect(dislike.getAttribute('aria-pressed')).toBe('true')
    // 从踩切到赞
    like.click()
    expect(h.emitted().feedback).toEqual([['up'], [null], ['up']])
    // 再次点击踩：取消
    dislike.click()
    expect(h.emitted().feedback).toEqual([['up'], [null], ['up'], [null]])
    h.unmount()
  })

  it('feedback：disabled 时守卫不触发', () => {
    const h = mountVapor(FitAiActions, {
      props: { content: '内容', feedback: 'up', disabled: true },
    })
    fireClick(button(h.container, '.fit-ai-actions__button--like'))
    fireClick(button(h.container, '.fit-ai-actions__button--dislike'))
    expect(h.emitted().feedback).toBeUndefined()
    expect(h.emitted()['update:feedback']).toBeUndefined()
    h.unmount()
  })

  it('disabled：全部按钮原生禁用、根节点 is-disabled、点击不触发', () => {
    const h = mountVapor(FitAiActions, {
      props: {
        content: '内容',
        disabled: true,
        actions: [{ id: 'share', label: '分享' }],
      },
    })
    expect(root(h.container).classList.contains('is-disabled')).toBe(true)
    const list = buttons(h.container)
    expect(list).toHaveLength(5)
    expect(list.every((item) => item.disabled)).toBe(true)
    for (const item of list) fireClick(item)
    expect(h.emitted().copy).toBeUndefined()
    expect(h.emitted().retry).toBeUndefined()
    expect(h.emitted().feedback).toBeUndefined()
    expect(h.emitted().action).toBeUndefined()
    h.unmount()
  })

  it('自定义操作：danger/disabled 样式与 action 载荷，disabled 单项不触发', () => {
    const actions: FitAiActionItem[] = [
      { id: 'share', label: '分享' },
      { id: 'delete', label: '删除', danger: true },
      { id: 'export', label: '导出', disabled: true },
    ]
    const h = mountVapor(FitAiActions, { props: { content: '内容', actions } })
    const custom = [
      ...h.container.querySelectorAll<HTMLButtonElement>('.fit-ai-actions__button--custom'),
    ]
    expect(custom.map((item) => item.textContent?.trim())).toEqual(['分享', '删除', '导出'])
    expect(custom[1]?.classList.contains('is-danger')).toBe(true)
    expect(custom[2]?.classList.contains('is-disabled')).toBe(true)
    expect(custom[2]?.disabled).toBe(true)
    custom[0]!.click()
    expect(h.emitted().action).toEqual([[actions[0]]])
    fireClick(custom[2]!)
    expect(h.emitted().action).toHaveLength(1)
    h.unmount()
  })

  it('default 插槽：位于内置/自定义按钮之后，暴露 { disabled, size }', () => {
    const h = mountVapor(FitAiActions, {
      props: { content: '内容', actions: [{ id: 'share', label: '分享' }], size: 'lg' },
      slots: {
        default: (p?: unknown) => {
          const { disabled, size } = p as { disabled: boolean; size: string }
          const node = document.createElement('span')
          node.className = 'slot-probe'
          node.textContent = `${String(disabled)}:${size}`
          return node as unknown as Block
        },
      },
    })
    expect(h.container.querySelector('.slot-probe')?.textContent).toBe('false:lg')
    const order = [...root(h.container).children].map((child) => child.className)
    expect(order.findIndex((name) => name.includes('slot-probe'))).toBeGreaterThan(
      order.findIndex((name) => name.includes('fit-ai-actions__button--custom')),
    )
    h.unmount()

    const disabled = mountVapor(FitAiActions, {
      props: { content: '内容', disabled: true },
      slots: {
        default: (p?: unknown) => {
          const { disabled: slotDisabled } = p as { disabled: boolean }
          const node = document.createElement('span')
          node.className = 'slot-probe'
          node.textContent = String(slotDisabled)
          return node as unknown as Block
        },
      },
    })
    expect(disabled.container.querySelector('.slot-probe')?.textContent).toBe('true')
    disabled.unmount()
  })

  it('size：显式 sm/lg 修饰类，缺省 md 并继承 ConfigProvider', () => {
    const h = mountVapor(FitAiActions, { props: { content: '内容', size: 'sm' } })
    expect(root(h.container).classList.contains('fit-ai-actions--sm')).toBe(true)
    h.unmount()
    const h2 = mountVapor(FitAiActions, {
      props: { content: '内容' },
      provide: { [CONFIG_CONTEXT_KEY]: configContext('lg') },
    })
    expect(root(h2.container).classList.contains('fit-ai-actions--lg')).toBe(true)
    h2.unmount()
    const h3 = mountVapor(FitAiActions, {
      props: { content: '内容', size: 'sm' },
      provide: { [CONFIG_CONTEXT_KEY]: configContext('lg') },
    })
    expect(root(h3.container).classList.contains('fit-ai-actions--sm')).toBe(true)
    h3.unmount()
  })

  it('i18n：en-US 文案、运行时切换 zh-CN、label 覆盖优先', async () => {
    const h = mountWithLocale(FitAiActions, { content: 'Hello' })
    expect(root(h.container).getAttribute('aria-label')).toBe('Message actions')
    expect(button(h.container, '.fit-ai-actions__button--copy').getAttribute('aria-label')).toBe(
      'Copy',
    )
    expect(button(h.container, '.fit-ai-actions__button--retry').getAttribute('aria-label')).toBe(
      'Retry',
    )
    expect(button(h.container, '.fit-ai-actions__button--like').getAttribute('aria-label')).toBe(
      'Like',
    )
    expect(button(h.container, '.fit-ai-actions__button--dislike').getAttribute('aria-label')).toBe(
      'Dislike',
    )
    mockClipboard({ writeText: vi.fn().mockResolvedValue(undefined) })
    button(h.container, '.fit-ai-actions__button--copy').click()
    await flush(h)
    expect(status(h.container).textContent).toBe('Copied')
    await h.setProps({ locale: 'zh-CN' })
    expect(root(h.container).getAttribute('aria-label')).toBe('消息操作')
    expect(status(h.container).textContent).toBe('已复制')
    h.unmount()

    const custom = mountWithLocale(FitAiActions, { content: 'Hello', label: 'Custom actions' })
    expect(root(custom.container).getAttribute('aria-label')).toBe('Custom actions')
    custom.unmount()
  })
})
