// 场景：BubbleList 500 条消息（计划 13.7 / ADR-006）。
// 计时口径：mount + nextTick 完成（消息构造不计入；每条消息经 FitAiBubble → Markdown 渲染）。
import { createVaporApp, nextTick } from 'vue'
import BubbleListView from '../components/bubble-list-view.vue'
import { assertCount } from './assertions'

export async function runBubbleList(): Promise<number> {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const app = createVaporApp(BubbleListView)
  const start = performance.now()
  app.mount(host)
  await nextTick()
  const elapsed = performance.now() - start
  // 负载自检：500 条消息必须全部渲染
  assertCount(host.querySelectorAll('.fit-ai-bubble').length, 500, 'BubbleList 渲染')
  app.unmount()
  host.remove()
  return elapsed
}
