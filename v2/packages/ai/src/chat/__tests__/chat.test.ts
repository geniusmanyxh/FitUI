import { describe, expect, it } from 'vitest'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import type { FitAiMessage, FitAiPrompt } from '../../types'
import FitAiChat from '../chat.vue'

function msg(id: string): FitAiMessage {
  return { id, role: 'assistant', content: `消息 ${id}`, status: 'completed' }
}

const promptItems: FitAiPrompt[] = [
  { id: 'p1', label: '总结要点', content: '请总结要点：' },
  { id: 'p2', label: '润色文案', content: '请润色：', disabled: true },
]

function root(container: HTMLElement): HTMLElement {
  const el = container.querySelector('.fit-ai-chat')
  expect(el).not.toBeNull()
  return el as HTMLElement
}

function textarea(container: HTMLElement): HTMLTextAreaElement {
  const el = container.querySelector('.fit-ai-chat__sender textarea')
  expect(el).not.toBeNull()
  return el as HTMLTextAreaElement
}

describe('FitAiChat', () => {
  it('默认组合：section 根 + 消息区 FitAiBubbleList + 输入区 FitAiSender，无提示词区', () => {
    const h = mountVapor(FitAiChat, { props: { items: [msg('a'), msg('b')] } })
    const el = root(h.container)
    expect(el.tagName).toBe('SECTION')
    expect(el.getAttribute('aria-label')).toBe('AI 会话')
    const messages = el.querySelector('.fit-ai-chat__messages')
    expect(messages?.querySelector('.fit-ai-bubble-list')).not.toBeNull()
    expect(messages?.querySelectorAll('.fit-ai-bubble-list__item')).toHaveLength(2)
    expect(textarea(h.container)).not.toBeNull()
    expect(el.querySelector('.fit-ai-chat__prompts')).toBeNull()
    h.unmount()
  })

  it('label 可访问名可定制', () => {
    const h = mountVapor(FitAiChat, { props: { label: '客服会话' } })
    expect(root(h.container).getAttribute('aria-label')).toBe('客服会话')
    h.unmount()
  })

  it('items/modelValue 受控透传', async () => {
    const h = mountVapor(FitAiChat, { props: { items: [msg('a')], modelValue: '草稿' } })
    expect(textarea(h.container).value).toBe('草稿')
    await h.setProps({ items: [msg('a'), msg('b')], modelValue: '更新' })
    expect(h.container.querySelectorAll('.fit-ai-bubble-list__item')).toHaveLength(2)
    expect(textarea(h.container).value).toBe('更新')
    h.unmount()
  })

  it('输入与提交事件透传：update:modelValue / submit（trim 由 Sender 保证）', async () => {
    const h = mountVapor(FitAiChat, { props: { modelValue: '' } })
    const ta = textarea(h.container)
    ta.value = '  你好  '
    ta.dispatchEvent(new Event('input', { bubbles: true }))
    expect(h.emitted()['update:modelValue']).toEqual([['  你好  ']])
    await h.setProps({ modelValue: '  你好  ' })
    ta.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    expect(h.emitted().submit).toEqual([['你好']])
    h.unmount()
  })

  it('loading 透传：停止按钮出现，点击透传 stop', async () => {
    const h = mountVapor(FitAiChat, { props: { modelValue: '', loading: false } })
    expect(h.container.querySelector('[aria-label="停止生成"]')).toBeNull()
    await h.setProps({ loading: true })
    const stop = h.container.querySelector('[aria-label="停止生成"]') as HTMLButtonElement
    expect(stop).not.toBeNull()
    stop.click()
    expect(h.emitted().stop).toEqual([[]])
    h.unmount()
  })

  it('prompts 提供时渲染提示词区，选择透传 prompt-select（disabled 守卫由 Prompts 保证）', async () => {
    const h = mountVapor(FitAiChat, { props: { prompts: promptItems } })
    const region = h.container.querySelector('.fit-ai-chat__prompts')
    expect(region?.querySelector('.fit-ai-prompts')).not.toBeNull()
    const buttons = region!.querySelectorAll<HTMLButtonElement>('.fit-ai-prompts__item')
    buttons[0]!.click()
    expect(h.emitted()['prompt-select']).toEqual([[promptItems[0]]])
    buttons[1]!.click()
    expect(h.emitted()['prompt-select']).toHaveLength(1)
    // 空数组不渲染提示词区
    await h.setProps({ prompts: [] })
    expect(h.container.querySelector('.fit-ai-chat__prompts')).toBeNull()
    h.unmount()
  })

  it('messages / sender 插槽替换默认组合，prompts 插槽在无 prompts 时也渲染该区', () => {
    const h = mountVapor(FitAiChat, {
      props: { items: [msg('a')] },
      slots: { messages: '自定义消息区', sender: '自定义输入区', prompts: '自定义提示词区' },
    })
    const el = root(h.container)
    expect(el.querySelector('.fit-ai-bubble-list')).toBeNull()
    expect(el.querySelector('.fit-ai-chat__messages')?.textContent).toContain('自定义消息区')
    expect(el.querySelector('.fit-ai-sender')).toBeNull()
    expect(el.querySelector('.fit-ai-chat__sender')?.textContent).toContain('自定义输入区')
    expect(el.querySelector('.fit-ai-chat__prompts')?.textContent).toContain('自定义提示词区')
    h.unmount()
  })

  it('default 插槽整体替换默认三区组合（8.3 自由组合用法）', () => {
    const h = mountVapor(FitAiChat, {
      props: { items: [msg('a')] },
      slots: { default: '完全自定义布局' },
    })
    const el = root(h.container)
    expect(el.textContent).toContain('完全自定义布局')
    expect(el.querySelector('.fit-ai-chat__messages')).toBeNull()
    expect(el.querySelector('.fit-ai-chat__sender')).toBeNull()
    expect(el.querySelector('.fit-ai-chat__prompts')).toBeNull()
    h.unmount()
  })
})
