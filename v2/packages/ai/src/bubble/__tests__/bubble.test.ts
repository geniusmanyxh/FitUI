import { describe, expect, it } from 'vitest'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import type { FitAiMessage } from '../../types'
import FitAiBubble from '../bubble.vue'

function msg(overrides: Partial<FitAiMessage> = {}): FitAiMessage {
  return { id: 'm1', role: 'assistant', content: '你好，**世界**', ...overrides }
}

function root(container: HTMLElement): HTMLElement {
  const el = container.querySelector('.fit-ai-bubble')
  expect(el).not.toBeNull()
  return el as HTMLElement
}

describe('FitAiBubble', () => {
  it('渲染 article 根元素，role 决定方位修饰类', async () => {
    const h = mountVapor(FitAiBubble, { props: { message: msg() } })
    const el = root(h.container)
    expect(el.tagName).toBe('ARTICLE')
    expect(el.classList.contains('fit-ai-bubble--assistant')).toBe(true)
    await h.setProps({ message: msg({ role: 'user' }) })
    expect(el.classList.contains('fit-ai-bubble--user')).toBe(true)
    expect(el.classList.contains('fit-ai-bubble--assistant')).toBe(false)
    await h.setProps({ message: msg({ role: 'system' }) })
    expect(el.classList.contains('fit-ai-bubble--system')).toBe(true)
    h.unmount()
  })

  it('内容默认经 FitAiMarkdown 渲染', () => {
    const h = mountVapor(FitAiBubble, { props: { message: msg() } })
    const el = root(h.container)
    expect(el.querySelector('.fit-ai-markdown')).not.toBeNull()
    expect(el.querySelector('strong')?.textContent).toBe('世界')
    h.unmount()
  })

  it('默认头像有可访问名（role=img + aria-label），名称按角色回退', async () => {
    const h = mountVapor(FitAiBubble, { props: { message: msg() } })
    const el = root(h.container)
    const avatar = el.querySelector('[role="img"]')
    expect(avatar?.getAttribute('aria-label')).toBe('助手头像')
    expect(el.querySelector('.fit-ai-bubble__name')?.textContent).toBe('助手')
    await h.setProps({ message: msg({ role: 'user' }) })
    expect(el.querySelector('[role="img"]')?.getAttribute('aria-label')).toBe('用户头像')
    expect(el.querySelector('.fit-ai-bubble__name')?.textContent).toBe('我')
    h.unmount()
  })

  it('avatar/name 插槽覆盖默认内容', () => {
    const h = mountVapor(FitAiBubble, {
      props: { message: msg() },
      slots: { avatar: '★', name: '小Fit' },
    })
    const el = root(h.container)
    expect(el.querySelector('.fit-ai-bubble__avatar')?.textContent).toBe('★')
    expect(el.querySelector('[role="img"]')).toBeNull()
    expect(el.querySelector('.fit-ai-bubble__name')?.textContent).toBe('小Fit')
    h.unmount()
  })

  it('default 插槽替换默认 markdown 内容', () => {
    const h = mountVapor(FitAiBubble, {
      props: { message: msg() },
      slots: { default: '自定义内容' },
    })
    const el = root(h.container)
    expect(el.querySelector('.fit-ai-markdown')).toBeNull()
    expect(el.querySelector('.fit-ai-bubble__content')?.textContent).toContain('自定义内容')
    h.unmount()
  })

  it('pending：占位指示 + role=status 播报，不渲染正文', () => {
    const h = mountVapor(FitAiBubble, { props: { message: msg({ status: 'pending' }) } })
    const el = root(h.container)
    expect(el.classList.contains('is-pending')).toBe(true)
    expect(el.querySelector('.fit-ai-bubble__placeholder')).not.toBeNull()
    expect(el.querySelector('.fit-ai-markdown')).toBeNull()
    const status = el.querySelector('[role="status"]')
    expect(status?.textContent).toContain('等待响应')
    h.unmount()
  })

  it('streaming：正文 + 光标指示 + 状态播报', () => {
    const h = mountVapor(FitAiBubble, { props: { message: msg({ status: 'streaming' }) } })
    const el = root(h.container)
    expect(el.classList.contains('is-streaming')).toBe(true)
    expect(el.querySelector('.fit-ai-markdown')).not.toBeNull()
    const cursor = el.querySelector('.fit-ai-bubble__cursor')
    expect(cursor).not.toBeNull()
    expect(cursor?.getAttribute('aria-hidden')).toBe('true')
    expect(el.querySelector('[role="status"]')?.textContent).toContain('正在生成')
    h.unmount()
  })

  it('error/cancelled：语义色状态提示', async () => {
    const h = mountVapor(FitAiBubble, { props: { message: msg({ status: 'error' }) } })
    const el = root(h.container)
    expect(el.classList.contains('is-error')).toBe(true)
    const status = el.querySelector('.fit-ai-bubble__status--error')
    expect(status?.textContent).toContain('生成失败')
    expect(status?.getAttribute('role')).toBe('status')
    await h.setProps({ message: msg({ status: 'cancelled' }) })
    expect(el.classList.contains('is-cancelled')).toBe(true)
    expect(el.querySelector('.fit-ai-bubble__status--cancelled')?.textContent).toContain('已取消')
    h.unmount()
  })

  it('completed/缺省 status：live region 常驻为空（is-empty 收起），无光标', async () => {
    const h = mountVapor(FitAiBubble, { props: { message: msg({ status: 'completed' }) } })
    const el = root(h.container)
    const region = el.querySelector('[role="status"]')
    expect(region).not.toBeNull()
    expect(region?.textContent).toBe('')
    expect(region?.classList.contains('is-empty')).toBe(true)
    expect(el.querySelector('.fit-ai-bubble__cursor')).toBeNull()
    await h.setProps({ message: msg() })
    expect(el.querySelector('[role="status"]')?.textContent).toBe('')
    h.unmount()
  })

  it('live region 常驻：idle 已存在且为空，状态切换仅变更文本不重建节点', async () => {
    const h = mountVapor(FitAiBubble, { props: { message: msg() } })
    const el = root(h.container)
    const region = el.querySelector('[role="status"]')
    expect(region).not.toBeNull()
    expect(region?.textContent).toBe('')
    await h.setProps({ message: msg({ status: 'pending' }) })
    expect(el.querySelector('[role="status"]')).toBe(region)
    expect(region?.textContent).toBe('等待响应…')
    expect(region?.classList.contains('is-empty')).toBe(false)
    await h.setProps({ message: msg({ status: 'streaming' }) })
    expect(el.querySelector('[role="status"]')).toBe(region)
    expect(region?.textContent).toBe('正在生成…')
    await h.setProps({ message: msg({ status: 'completed' }) })
    expect(el.querySelector('[role="status"]')).toBe(region)
    expect(region?.textContent).toBe('')
    expect(region?.classList.contains('is-empty')).toBe(true)
    await h.setProps({ message: msg({ status: 'error' }) })
    expect(el.querySelector('[role="status"]')).toBe(region)
    expect(region?.textContent).toBe('生成失败')
    h.unmount()
  })

  it('message 受控更新：内容与状态联动', async () => {
    const h = mountVapor(FitAiBubble, {
      props: { message: msg({ status: 'streaming', content: '第一段' }) },
    })
    const el = root(h.container)
    expect(el.textContent).toContain('第一段')
    await h.setProps({ message: msg({ status: 'completed', content: '第一段第二段' }) })
    expect(el.textContent).toContain('第一段第二段')
    expect(el.querySelector('.fit-ai-bubble__cursor')).toBeNull()
    expect(el.querySelector('[role="status"]')?.textContent).toBe('')
    h.unmount()
  })
})
