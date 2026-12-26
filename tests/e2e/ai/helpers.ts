// Q02 AI 流式测试共享辅助：page.clock 定格时间线 + 页内 setTimeout 追踪器。
// full-chat 模拟流时间线（源码 chat/examples/full-chat.vue）：
// t0 发送 → t400 第 1 段 → 每 60ms 一段（t700 第 6 段）→ t760 completed。
// clock 只伪造主世界计时器；Playwright 断言/点击走 utility world 真实计时，不受暂停影响。
import type { Locator, Page } from '@playwright/test'
import { expect } from '../../../internal/testing/src/playwright/index'

export const FULL_REPLY = '你好，我是 Fit 助手。很高兴为你服务！'

/** 每段增量后的精确累积文本（证明逐段渲染而非一次性输出）。 */
export const CHUNK_TEXTS = [
  '你好',
  '你好，我是',
  '你好，我是 Fit 助手',
  '你好，我是 Fit 助手。很高兴',
  '你好，我是 Fit 助手。很高兴为你服务',
  FULL_REPLY,
] as const

interface Q02Timers {
  pending: Set<number>
  created: number[]
}

type TimerWindow = Window & { __q02Timers: Q02Timers }

export interface FullChatContext {
  chat: Locator
  status: Locator
  textarea: Locator
  /** 追踪器基线：此前创建的计时器不计入悬空断言 */
  base: number
}

/**
 * 打开 full-chat 演示并暂停时钟：
 * install → goto → 等挂载（load 可能早于 vapor 挂载）→ pauseAt 定格 → 包装计时器。
 * 包装在 goto 之后进行：delay 每次调用时取全局绑定，包装对后续所有 delay 生效。
 */
export async function openFullChat(
  page: Page,
  theme: 'light' | 'dark' = 'light',
): Promise<FullChatContext> {
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') })
  await page.goto(`/demo/ai/chat/full-chat?theme=${theme}`)
  const status = page.getByTestId('full-chat-status')
  await expect(status).toBeVisible()
  await page.clock.pauseAt(new Date('2026-01-01T00:01:00Z'))
  await page.evaluate(() => {
    const w = window as unknown as TimerWindow
    const fakeSet = w.setTimeout.bind(w)
    const fakeClear = w.clearTimeout.bind(w)
    const timers: Q02Timers = { pending: new Set<number>(), created: [] }
    w.__q02Timers = timers
    w.setTimeout = ((handler: TimerHandler, timeout?: number, ...args: unknown[]) => {
      const id = fakeSet(
        (...fired: unknown[]) => {
          timers.pending.delete(id)
          if (typeof handler === 'function') handler(...fired)
        },
        timeout,
        ...args,
      )
      timers.pending.add(id)
      timers.created.push(id)
      return id
    }) as typeof w.setTimeout
    w.clearTimeout = (id?: number) => {
      if (id !== undefined) timers.pending.delete(id)
      fakeClear(id)
    }
  })
  const base = await page.evaluate(
    () => (window as unknown as TimerWindow).__q02Timers.created.length,
  )
  const chat = page.getByTestId('full-chat')
  return { chat, status, textarea: chat.locator('textarea'), base }
}

/** 读取基线之后创建且仍未触发/未被 clear 的计时器 id（悬空计时器证据）。 */
export async function timerSnapshot(
  page: Page,
  base: number,
): Promise<{ createdCount: number; dangling: number[] }> {
  return page.evaluate((b) => {
    const t = (window as unknown as TimerWindow).__q02Timers
    return {
      createdCount: t.created.length,
      dangling: t.created.slice(b).filter((id) => t.pending.has(id)),
    }
  }, base)
}

/**
 * 冻结模拟流并恢复时钟（无障碍 axe 专用）：
 * clear 全部悬空计时器使生成器停在当前增量（promise 永挂起，状态保持 streaming），
 * 随后 resume 让 axe 内部计时器可正常运行。abort 监听仍在，停止按钮依旧可终止。
 */
export async function freezeStreamAndResume(page: Page): Promise<void> {
  await page.evaluate(() => {
    const w = window as unknown as TimerWindow
    // Set 迭代中删除当前元素是规范允许的安全操作（clearTimeout 包装会 delete）
    for (const id of w.__q02Timers.pending) w.clearTimeout(id)
  })
  await page.clock.resume()
}
