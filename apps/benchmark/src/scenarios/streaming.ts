// 场景：Streaming 连续 1000 次内容增量（计划 13.7 / ADR-006）。
// 计时口径：单条 streaming 消息 content 逐片段追加，每次增量 await nextTick（一次渲染提交）；
// 挂载不计入。数据为等价确定性片段（ai-mock interval 计时器 4ms 钳制会污染计时，见报告口径）。
import { createVaporApp, nextTick } from 'vue'
import StreamingView from '../components/streaming-view.vue'
import { assertIncludes } from './assertions'
import { makeStreamChunks } from './data'
import { streamMessage } from './state'

const chunks = makeStreamChunks(1000)

export async function runStreaming(): Promise<number> {
  streamMessage.content = ''
  const host = document.createElement('div')
  document.body.appendChild(host)
  const app = createVaporApp(StreamingView)
  app.mount(host)
  await nextTick()
  const start = performance.now()
  for (const chunk of chunks) {
    streamMessage.content += chunk
    await nextTick()
  }
  const elapsed = performance.now() - start
  // 负载自检：末片段必须已渲染（防止响应性断链导致空转计时）
  assertIncludes(host.textContent, '片段1000', 'Streaming 最终增量')
  app.unmount()
  host.remove()
  return elapsed
}
