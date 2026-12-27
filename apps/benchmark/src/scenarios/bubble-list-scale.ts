// E03 专项场景：AI BubbleList 100 / 500 / 1000 条历史消息。
// 计时口径：mount + nextTick 完成（消息构造不计入；每条消息经 FitAiBubble → Markdown 渲染）。
import { createVaporApp, nextTick } from 'vue'
import { FitAiBubbleList } from '../../../../packages/ai/src/bubble-list/index'
import type { FitAiMessage } from '../../../../packages/ai/src/types'
import { assertCount } from './assertions'
import { makeMessages } from './data'

const messageCache = new Map<number, FitAiMessage[]>()

function messagesFor(count: number): FitAiMessage[] {
  let messages = messageCache.get(count)
  if (!messages) {
    messages = makeMessages(count)
    messageCache.set(count, messages)
  }
  return messages
}

export async function runBubbleListScale(count: number): Promise<number> {
  const items = messagesFor(count)
  const host = document.createElement('div')
  document.body.appendChild(host)
  const app = createVaporApp(FitAiBubbleList, { items })
  const start = performance.now()
  app.mount(host)
  await nextTick()
  const elapsed = performance.now() - start
  // 负载自检：消息气泡与列表项数量与规模一致
  assertCount(
    host.querySelectorAll('.fit-ai-bubble').length,
    count,
    `BubbleList 规模(${count}) 消息数`,
  )
  assertCount(
    host.querySelectorAll('.fit-ai-bubble-list__item').length,
    count,
    `BubbleList 规模(${count}) 列表项数`,
  )
  app.unmount()
  host.remove()
  return elapsed
}
