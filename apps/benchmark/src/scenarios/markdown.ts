// E03 专项场景：AI Markdown 长文本 + 代码块 + 表格混合流式输出。
// 计时口径：逐片段追加 content 并 await nextTick（挂载不计入）；代码块使用 text 语言，
// 不触发 shiki 异步 chunk 加载，保证流式计时确定性（语法高亮体积见 Q03 OBS-03）。
import { createVaporApp, nextTick } from 'vue'
import MarkdownView from '../components/markdown-view.vue'
import { assertCondition, assertCount, assertIncludes } from './assertions'
import { makeMarkdownDocument } from './data'
import { markdownContent } from './state'

const FULL = makeMarkdownDocument()
const CHUNK_SIZE = 64
const chunks = Array.from({ length: Math.ceil(FULL.length / CHUNK_SIZE) }, (_, i) =>
  FULL.slice(0, (i + 1) * CHUNK_SIZE),
)

export async function runMarkdownStreaming(): Promise<number> {
  markdownContent.value = ''
  const host = document.createElement('div')
  document.body.appendChild(host)
  const app = createVaporApp(MarkdownView)
  app.mount(host)
  await nextTick()
  const start = performance.now()
  for (const partial of chunks) {
    markdownContent.value = partial
    await nextTick()
  }
  const elapsed = performance.now() - start
  // 负载自检：最终文本、代码块 40 行、表格 24 行与段落块均已渲染
  assertIncludes(host.textContent, '结束标记：流式输出完成。', 'AI Markdown 流式最终文本')
  assertCount(host.querySelectorAll('.fit-ai-markdown__pre').length, 1, 'AI Markdown 代码块数')
  assertCount(
    host.querySelectorAll('.fit-ai-markdown__pre .fit-ai-markdown__line').length,
    40,
    'AI Markdown 代码块行数',
  )
  assertCount(
    host.querySelectorAll('.fit-ai-markdown__block table').length,
    1,
    'AI Markdown 表格数',
  )
  assertCount(
    host.querySelectorAll('.fit-ai-markdown__block table tbody tr').length,
    24,
    'AI Markdown 表格行数',
  )
  assertCondition(
    host.querySelectorAll('.fit-ai-markdown__block').length >= 24,
    'AI Markdown 段落块数',
  )
  app.unmount()
  host.remove()
  return elapsed
}
