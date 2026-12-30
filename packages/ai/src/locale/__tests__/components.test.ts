import { computed, createComponent, nextTick, reactive } from 'vue'
import type { VaporComponent } from 'vue'
import { describe, expect, it } from 'vitest'
import { CONFIG_CONTEXT_KEY } from '@fit-internal/composables'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import type { FitAiMessage } from '../../types'
import FitAiBubble from '../../bubble/bubble.vue'
import FitAiBubbleList from '../../bubble-list/bubble-list.vue'
import FitAiChat from '../../chat/chat.vue'
import FitAiMarkdown from '../../markdown/markdown.vue'
import FitAiPrompts from '../../prompts/prompts.vue'
import FitAiSender from '../../sender/sender.vue'
import { FitAiConfigProvider } from '../index'

function mountWithAiLocale(
  Component: VaporComponent,
  props: Record<string, unknown> = {},
  locale = 'en-US',
) {
  const rawProps = Object.fromEntries(
    Object.entries(props).map(([key, value]) => [key, () => value]),
  )
  return mountVapor(FitAiConfigProvider, {
    props: { locale },
    slots: { default: () => createComponent(Component, rawProps, null, true) },
  })
}

function q<T extends Element = HTMLElement>(container: HTMLElement, selector: string): T {
  const el = container.querySelector<T>(selector)
  if (!el) throw new Error(`未找到元素：${selector}`)
  return el
}

function text(container: HTMLElement, selector: string): string {
  return q(container, selector).textContent?.trim() ?? ''
}

function msg(id: string, overrides: Partial<FitAiMessage> = {}): FitAiMessage {
  return { id, role: 'assistant', content: `Message ${id}`, status: 'completed', ...overrides }
}

function mockGeometry(el: HTMLElement, scrollHeight = 600, clientHeight = 200) {
  const state = { scrollTop: 0, scrollHeight, clientHeight }
  Object.defineProperty(el, 'scrollHeight', {
    configurable: true,
    get: () => state.scrollHeight,
  })
  Object.defineProperty(el, 'clientHeight', {
    configurable: true,
    get: () => state.clientHeight,
  })
  Object.defineProperty(el, 'scrollTop', {
    configurable: true,
    get: () => state.scrollTop,
    set: (value: number) => {
      state.scrollTop = Math.max(0, Math.min(value, state.scrollHeight - state.clientHeight))
    },
  })
  return state
}

describe('FitAiBubble 国际化', () => {
  it('en-US 角色名 / 头像标签 / 头像字符 / 状态文案', async () => {
    const h = mountWithAiLocale(FitAiBubble, {
      message: msg('a', { role: 'assistant', status: 'streaming' }),
    })
    expect(text(h.container, '.fit-ai-bubble__name')).toBe('Assistant')
    expect(q(h.container, '.fit-ai-bubble__avatar-default').getAttribute('aria-label')).toBe(
      'Assistant avatar',
    )
    expect(text(h.container, '.fit-ai-bubble__avatar-default')).toBe('AI')
    expect(text(h.container, '.fit-ai-bubble__status')).toBe('Generating…')
    await h.setProps({ locale: 'zh-CN' })
    expect(text(h.container, '.fit-ai-bubble__name')).toBe('助手')
    expect(q(h.container, '.fit-ai-bubble__avatar-default').getAttribute('aria-label')).toBe(
      '助手头像',
    )
    expect(text(h.container, '.fit-ai-bubble__status')).toBe('正在生成…')
    h.unmount()

    const user = mountWithAiLocale(FitAiBubble, {
      message: msg('u', { role: 'user', status: 'completed' }),
    })
    expect(text(user.container, '.fit-ai-bubble__name')).toBe('You')
    expect(q(user.container, '.fit-ai-bubble__avatar-default').getAttribute('aria-label')).toBe(
      'User avatar',
    )
    expect(text(user.container, '.fit-ai-bubble__avatar-default')).toBe('U')
    expect(text(user.container, '.fit-ai-bubble__status')).toBe('')
    user.unmount()

    const system = mountWithAiLocale(FitAiBubble, {
      message: msg('s', { role: 'system', status: 'cancelled' }),
    })
    expect(text(system.container, '.fit-ai-bubble__name')).toBe('System')
    expect(q(system.container, '.fit-ai-bubble__avatar-default').getAttribute('aria-label')).toBe(
      'System avatar',
    )
    expect(text(system.container, '.fit-ai-bubble__avatar-default')).toBe('S')
    expect(text(system.container, '.fit-ai-bubble__status')).toBe('Generation cancelled')
    system.unmount()

    const pending = mountWithAiLocale(FitAiBubble, {
      message: msg('p', { status: 'pending' }),
    })
    expect(text(pending.container, '.fit-ai-bubble__status')).toBe('Waiting for response…')
    pending.unmount()

    const error = mountWithAiLocale(FitAiBubble, {
      message: msg('e', { status: 'error' }),
    })
    expect(text(error.container, '.fit-ai-bubble__status')).toBe('Generation failed')
    error.unmount()
  })
})

describe('FitAiBubbleList 国际化', () => {
  it('en-US aria-label / 新消息按钮，显式 label 优先，运行时切换', async () => {
    const list = reactive<FitAiMessage[]>([msg('a'), msg('b')])
    const h = mountWithAiLocale(FitAiBubbleList, { items: list })
    const log = q(h.container, '.fit-ai-bubble-list__scroll')
    expect(log.getAttribute('aria-label')).toBe('Message list')
    const geo = mockGeometry(log)
    await nextTick()
    geo.scrollTop = 0
    log.dispatchEvent(new Event('scroll'))
    geo.scrollHeight = 800
    list.push(msg('c'))
    await nextTick()
    const newBtn = q(h.container, '.fit-ai-bubble-list__new')
    expect(newBtn.textContent?.trim()).toBe('New messages')
    await h.setProps({ locale: 'zh-CN' })
    expect(q(h.container, '.fit-ai-bubble-list__scroll').getAttribute('aria-label')).toBe(
      '消息列表',
    )
    expect(q(h.container, '.fit-ai-bubble-list__new').textContent?.trim()).toBe('新消息')
    h.unmount()

    const custom = mountWithAiLocale(FitAiBubbleList, {
      items: [msg('a')],
      label: 'Conversation log',
    })
    expect(q(custom.container, '.fit-ai-bubble-list__scroll').getAttribute('aria-label')).toBe(
      'Conversation log',
    )
    custom.unmount()
  })

  it('历史加载文案：en-US 与 zh-CN（加载/加载中/失败/重试）', () => {
    const enLoad = mountWithAiLocale(FitAiBubbleList, { items: [msg('a')], hasMore: true })
    expect(text(enLoad.container, '.fit-ai-bubble-list__history-button')).toBe(
      'Load earlier messages',
    )
    enLoad.unmount()

    const enLoading = mountWithAiLocale(FitAiBubbleList, {
      items: [msg('a')],
      hasMore: true,
      loadingHistory: true,
    })
    expect(text(enLoading.container, '.fit-ai-bubble-list__history-loading')).toBe(
      'Loading earlier messages…',
    )
    enLoading.unmount()

    const enError = mountWithAiLocale(FitAiBubbleList, {
      items: [msg('a')],
      hasMore: true,
      historyError: true,
    })
    expect(text(enError.container, '.fit-ai-bubble-list__history-error')).toBe(
      'Failed to load earlier messages',
    )
    expect(text(enError.container, '.fit-ai-bubble-list__history-button')).toBe(
      'Retry loading earlier messages',
    )
    enError.unmount()

    const zhError = mountWithAiLocale(
      FitAiBubbleList,
      { items: [msg('a')], hasMore: true, historyError: true },
      'zh-CN',
    )
    expect(text(zhError.container, '.fit-ai-bubble-list__history-error')).toBe('历史消息加载失败')
    expect(text(zhError.container, '.fit-ai-bubble-list__history-button')).toBe('重试加载历史消息')
    zhError.unmount()
  })
})

describe('FitAiChat / FitAiMarkdown / FitAiPrompts 国际化', () => {
  it('FitAiChat en-US aria-label、显式 label 优先、运行时切换', async () => {
    const h = mountWithAiLocale(FitAiChat, { items: [msg('a')] })
    expect(q(h.container, '.fit-ai-chat').getAttribute('aria-label')).toBe('AI conversation')
    await h.setProps({ locale: 'zh-CN' })
    expect(q(h.container, '.fit-ai-chat').getAttribute('aria-label')).toBe('AI 会话')
    h.unmount()

    const custom = mountWithAiLocale(FitAiChat, { items: [msg('a')], label: 'Support chat' })
    expect(q(custom.container, '.fit-ai-chat').getAttribute('aria-label')).toBe('Support chat')
    custom.unmount()
  })

  it('FitAiMarkdown 代码块 aria-label 随语言切换', async () => {
    const h = mountWithAiLocale(FitAiMarkdown, {
      content: '```js\nconst a = 1\n```\n\n    indented code',
    })
    const pres = [...h.container.querySelectorAll('.fit-ai-markdown__pre')]
    expect(pres).toHaveLength(2)
    expect(pres[0]!.getAttribute('aria-label')).toBe('javascript code block')
    expect(pres[1]!.getAttribute('aria-label')).toBe('Code block')
    await h.setProps({ locale: 'zh-CN' })
    const presZh = [...h.container.querySelectorAll('.fit-ai-markdown__pre')]
    expect(presZh[0]!.getAttribute('aria-label')).toBe('javascript 代码块')
    expect(presZh[1]!.getAttribute('aria-label')).toBe('代码块')
    h.unmount()
  })

  it('FitAiPrompts en-US aria-label、显式 label 优先、运行时切换', async () => {
    const items = [{ id: 'p1', label: 'Summarize', content: 'Summarize this' }]
    const h = mountWithAiLocale(FitAiPrompts, { items })
    expect(q(h.container, '.fit-ai-prompts').getAttribute('aria-label')).toBe('Prompts')
    await h.setProps({ locale: 'zh-CN' })
    expect(q(h.container, '.fit-ai-prompts').getAttribute('aria-label')).toBe('提示词')
    h.unmount()

    const custom = mountWithAiLocale(FitAiPrompts, { items, label: 'Quick prompts' })
    expect(q(custom.container, '.fit-ai-prompts').getAttribute('aria-label')).toBe('Quick prompts')
    custom.unmount()
  })
})

describe('FitAiSender 国际化', () => {
  it('en-US label / 发送 / 停止 / 状态播报与运行时切换', async () => {
    const h = mountWithAiLocale(FitAiSender, { modelValue: 'Hello' })
    expect(text(h.container, '.fit-ai-sender__label')).toBe('Message input')
    expect(q(h.container, '.fit-ai-sender__action--send').getAttribute('aria-label')).toBe('Send')
    await h.setProps({ locale: 'zh-CN' })
    expect(text(h.container, '.fit-ai-sender__label')).toBe('消息输入')
    expect(q(h.container, '.fit-ai-sender__action--send').getAttribute('aria-label')).toBe('发送')
    h.unmount()

    const loading = mountWithAiLocale(FitAiSender, { modelValue: 'Hello', loading: true })
    expect(q(loading.container, '.fit-ai-sender__action--stop').getAttribute('aria-label')).toBe(
      'Stop generating',
    )
    expect(text(loading.container, '.fit-ai-sender__status')).toBe('Generating response')
    loading.unmount()

    const stopped = mountVapor(FitAiSender, {
      props: { modelValue: 'Hello', loading: true },
      provide: {
        [CONFIG_CONTEXT_KEY]: {
          size: computed(() => 'md' as const),
          locale: computed(() => 'en-US'),
          primaryColor: computed(() => undefined),
          resolvedTheme: computed(() => 'light' as const),
          teleportProps: computed(() => ({ 'data-fit-theme': 'light' as const })),
        },
      },
    })
    q(stopped.container, '.fit-ai-sender__action--stop').click()
    await stopped.setProps({ loading: false })
    expect(text(stopped.container, '.fit-ai-sender__status')).toBe('Generation stopped')
    stopped.unmount()

    const custom = mountWithAiLocale(FitAiSender, { modelValue: 'Hello', label: 'Ask anything' })
    expect(text(custom.container, '.fit-ai-sender__label')).toBe('Ask anything')
    custom.unmount()
  })

  it('长文案：长状态与错误信息完整渲染，发送/停止操作保留', () => {
    const h = mountWithAiLocale(FitAiSender, {
      modelValue: 'Hello',
      error: 'The request failed because the upstream service returned an unexpected response.',
    })
    expect(text(h.container, '.fit-ai-sender__error')).toBe(
      'The request failed because the upstream service returned an unexpected response.',
    )
    expect(h.container.querySelector('.fit-ai-sender__action--send')).not.toBeNull()
    h.unmount()
  })
})
