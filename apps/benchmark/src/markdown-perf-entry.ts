// A07 Markdown 解析/渲染成本基准页面入口（优化前后共用同一测量口径）。
// 场景：parse-*（纯解析）、mount-*（首次挂载渲染）、update-*（尾部追加更新）、stream-*（分片流式）。
// 代码块使用 text 语言，不触发 shiki 异步加载；高亮缓存由单元测试与资源指标单独度量。
import { createVaporApp, nextTick } from 'vue'
import { parseMarkdownBlocks } from '../../../packages/ai/src/markdown/parse'
import MarkdownPerfView from './components/markdown-perf-view.vue'
import { MARKDOWN_PERF_DATASETS, datasetById } from './markdown-perf-data'
import { markdownPerfContent } from './markdown-perf-state'

declare global {
  interface Window {
    __FIT_MARKDOWN_PERF_READY__?: boolean
    __FIT_MARKDOWN_PERF_RUN__?: (scenario: string) => Promise<number>
    __FIT_MARKDOWN_PERF_DATASETS__?: Array<{ id: string; label: string; chars: number }>
  }
}

const PARSE_ITERATIONS = 10
const STREAM_CHUNK_SIZE = 64

function createHost(): HTMLDivElement {
  const host = document.createElement('div')
  document.body.appendChild(host)
  return host
}

function assertCondition(condition: boolean, label: string): void {
  if (!condition) throw new Error(`${label} 自检失败`)
}

function validateDatasetDom(host: HTMLElement, id: string): void {
  const root = host.querySelector('.fit-ai-markdown')
  assertCondition(root !== null, `${id} 根节点`)
  if (id === 'plain') {
    assertCondition(
      host.querySelectorAll('.fit-ai-markdown__block').length === 200,
      `${id} 段落块数`,
    )
    assertCondition(host.textContent?.includes('第 200 段纯文本') === true, `${id} 末段文本`)
  } else if (id === 'code') {
    assertCondition(host.querySelectorAll('.fit-ai-markdown__pre').length === 1, `${id} 代码块数`)
    assertCondition(
      host.querySelectorAll('.fit-ai-markdown__line').length === 800,
      `${id} 代码块行数`,
    )
    assertCondition(host.textContent?.includes('代码块结束标记。') === true, `${id} 结束文本`)
  } else if (id === 'table') {
    assertCondition(host.querySelectorAll('table').length === 1, `${id} 表格数`)
    assertCondition(host.querySelectorAll('tbody tr').length === 400, `${id} 表格行数`)
    assertCondition(host.textContent?.includes('表格结束标记。') === true, `${id} 结束文本`)
  } else {
    assertCondition(host.querySelectorAll('.fit-ai-markdown__pre').length === 1, `${id} 代码块数`)
    assertCondition(
      host.querySelectorAll('.fit-ai-markdown__line').length === 120,
      `${id} 代码块行数`,
    )
    assertCondition(host.querySelectorAll('table').length === 1, `${id} 表格数`)
    assertCondition(host.querySelectorAll('tbody tr').length === 160, `${id} 表格行数`)
    assertCondition(
      host.textContent?.includes('结束标记：流式输出完成。') === true,
      `${id} 结束文本`,
    )
  }
}

async function runParse(id: string): Promise<number> {
  const { content } = datasetById(id)
  const start = performance.now()
  let total = 0
  for (let i = 0; i < PARSE_ITERATIONS; i++) {
    const blocks = parseMarkdownBlocks(content)
    total += blocks.length
  }
  const elapsed = performance.now() - start
  assertCondition(total > 0, `${id} 解析块数`)
  return elapsed / PARSE_ITERATIONS
}

async function runMount(id: string): Promise<number> {
  const { content } = datasetById(id)
  markdownPerfContent.value = content
  const host = createHost()
  const start = performance.now()
  const app = createVaporApp(MarkdownPerfView)
  app.mount(host)
  await nextTick()
  const elapsed = performance.now() - start
  validateDatasetDom(host, id)
  app.unmount()
  host.remove()
  return elapsed
}

async function runUpdate(id: string): Promise<number> {
  const { content } = datasetById(id)
  markdownPerfContent.value = content
  const host = createHost()
  const app = createVaporApp(MarkdownPerfView)
  app.mount(host)
  await nextTick()
  validateDatasetDom(host, id)
  const start = performance.now()
  markdownPerfContent.value = `${content}\n\n追加更新段落：验证尾部增量解析与块缓存。`
  await nextTick()
  const elapsed = performance.now() - start
  assertCondition(host.textContent?.includes('追加更新段落') === true, `${id} 追加更新文本`)
  app.unmount()
  host.remove()
  return elapsed
}

async function runStream(id: string): Promise<number> {
  const { content } = datasetById(id)
  const chunks = Array.from({ length: Math.ceil(content.length / STREAM_CHUNK_SIZE) }, (_, i) =>
    content.slice(0, (i + 1) * STREAM_CHUNK_SIZE),
  )
  markdownPerfContent.value = ''
  const host = createHost()
  const app = createVaporApp(MarkdownPerfView)
  app.mount(host)
  await nextTick()
  const start = performance.now()
  for (const partial of chunks) {
    markdownPerfContent.value = partial
    await nextTick()
  }
  const elapsed = performance.now() - start
  validateDatasetDom(host, id)
  app.unmount()
  host.remove()
  return elapsed
}

async function runScenario(scenario: string): Promise<number> {
  const [kind, id] = scenario.split('-') as [string, string]
  if (kind === 'parse') return runParse(id)
  if (kind === 'mount') return runMount(id)
  if (kind === 'update') return runUpdate(id)
  if (kind === 'stream') return runStream(id)
  throw new Error(`未知 Markdown 性能场景：${scenario}`)
}

async function main(): Promise<void> {
  const style = document.createElement('style')
  style.textContent =
    '*, *::before, *::after { animation: none !important; transition: none !important; }'
  document.head.appendChild(style)
  await document.fonts.ready
  window.__FIT_MARKDOWN_PERF_DATASETS__ = MARKDOWN_PERF_DATASETS.map((dataset) => ({
    id: dataset.id,
    label: dataset.label,
    chars: dataset.content.length,
  }))
  window.__FIT_MARKDOWN_PERF_RUN__ = runScenario
  window.__FIT_MARKDOWN_PERF_READY__ = true
}

void main()
