import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import type { VaporMountResult } from '../../../../../internal/testing/src/mount'
import FullChat from '../examples/full-chat.vue'

// full-chat 组合演示全链路（fake timers）：发送→pending→streaming→completed /
// 停止 / pending 期取消 / 错误保留内容 / 卸载 abort 清理计时器（O-4 范式证据）。

const FULL_TEXT = '你好，我是 Fit 助手。很高兴为你服务！'

function textarea(h: VaporMountResult): HTMLTextAreaElement {
  return h.container.querySelector('.fit-ai-sender textarea') as HTMLTextAreaElement
}

function status(h: VaporMountResult): string {
  return h.container.querySelector('[data-testid="full-chat-status"]')?.textContent ?? ''
}

function lastBubble(h: VaporMountResult): HTMLElement {
  const list = h.container.querySelectorAll('.fit-ai-bubble-list__item')
  return list[list.length - 1] as HTMLElement
}

async function send(h: VaporMountResult, text: string) {
  const ta = textarea(h)
  ta.value = text
  ta.dispatchEvent(new Event('input', { bubbles: true }))
  await nextTick()
  ta.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
  await nextTick()
}

function stopButton(h: VaporMountResult): HTMLButtonElement {
  return h.container.querySelector('[aria-label="停止生成"]') as HTMLButtonElement
}

describe('chat/full-chat 演示', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('发送 → pending → streaming 增量 → completed，输入清空', async () => {
    const h = mountVapor(FullChat)
    await send(h, '介绍一下你自己')
    expect(status(h)).toBe('pending')
    expect(textarea(h).value).toBe('')
    expect(h.container.textContent).toContain('介绍一下你自己')

    // pending 400ms 后首段增量，进入 streaming
    await vi.advanceTimersByTimeAsync(400)
    expect(status(h)).toBe('streaming')
    expect(lastBubble(h).textContent).toContain('你好')

    // 每 60ms 一段直至完成
    await vi.advanceTimersByTimeAsync(1000)
    expect(status(h)).toBe('completed')
    expect(lastBubble(h).textContent).toContain(FULL_TEXT)
    expect(stopButton(h)).toBeNull()
    expect(vi.getTimerCount()).toBe(0)
    h.unmount()
  })

  it('streaming 期停止：状态 cancelled，已产出内容保留，无遗留计时器', async () => {
    const h = mountVapor(FullChat)
    await send(h, '你好')
    await vi.advanceTimersByTimeAsync(400 + 120)
    expect(status(h)).toBe('streaming')
    // 只取正文区（状态 live region 文案随状态切换，不属于产出内容）
    const partial = lastBubble(h).querySelector('.fit-ai-bubble__content')?.textContent ?? ''
    expect(partial.length).toBeGreaterThan(0)
    expect(partial).not.toContain(FULL_TEXT)

    stopButton(h).click()
    await vi.advanceTimersByTimeAsync(1)
    expect(status(h)).toBe('cancelled')
    expect(lastBubble(h).querySelector('.fit-ai-bubble__content')?.textContent).toBe(partial)
    expect(vi.getTimerCount()).toBe(0)
    h.unmount()
  })

  it('pending 期取消：状态 cancelled 且无正文，无遗留计时器', async () => {
    const h = mountVapor(FullChat)
    await send(h, '你好')
    await vi.advanceTimersByTimeAsync(100)
    expect(status(h)).toBe('pending')
    stopButton(h).click()
    await vi.advanceTimersByTimeAsync(1)
    expect(status(h)).toBe('cancelled')
    // cancelled 保留正文区结构，但 pending 期取消未产出任何内容
    expect(lastBubble(h).querySelector('.fit-ai-bubble__content')?.textContent).toBe('')
    expect(vi.getTimerCount()).toBe(0)
    h.unmount()
  })

  it('错误路径：下次回复模拟失败，状态 error 且已产出内容保留', async () => {
    const h = mountVapor(FullChat)
    const failBtn = h.container.querySelector(
      '[data-testid="full-chat-fail-next"]',
    ) as HTMLButtonElement
    failBtn.click()
    await nextTick()
    expect(failBtn.getAttribute('aria-pressed')).toBe('true')

    await send(h, '触发错误')
    await vi.advanceTimersByTimeAsync(2000)
    expect(status(h)).toBe('error')
    const content = lastBubble(h).querySelector('.fit-ai-bubble__content')?.textContent ?? ''
    expect(content.length).toBeGreaterThan(0)
    expect(content).not.toContain(FULL_TEXT)
    expect(vi.getTimerCount()).toBe(0)

    // 失败开关一次性：下次回复正常完成
    expect(failBtn.getAttribute('aria-pressed')).toBe('false')
    await send(h, '再来一次')
    await vi.advanceTimersByTimeAsync(2000)
    expect(status(h)).toBe('completed')
    h.unmount()
  })

  it('O-4 范式：卸载时 abort，abort-aware delay 清理计时器（getTimerCount 归零）', async () => {
    const h = mountVapor(FullChat)
    await send(h, '卸载中断')
    await vi.advanceTimersByTimeAsync(400 + 60)
    expect(status(h)).toBe('streaming')
    expect(vi.getTimerCount()).toBeGreaterThan(0)
    h.unmount()
    // abort 触发 clearTimeout：无悬空计时器继续写入已卸载组件
    expect(vi.getTimerCount()).toBe(0)
  })

  it('提示词选择填入输入框', async () => {
    const h = mountVapor(FullChat)
    const prompt = h.container.querySelector('.fit-ai-prompts__item') as HTMLButtonElement
    prompt.click()
    await nextTick()
    expect(textarea(h).value).not.toBe('')
    h.unmount()
  })
})
