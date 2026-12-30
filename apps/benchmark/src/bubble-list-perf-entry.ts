// A08 BubbleList 长会话性能基准页面入口（优化前后同一口径）：
// 可变高度消息（1–9 段）下测量同步挂载、分批渲染、流式更新、追加、历史前插锚定与滚动表现。
// 数据确定性生成；计时不含消息构造；每次运行独立挂载/卸载并做负载自检。
import { createVaporApp, nextTick, reactive } from 'vue'
import '../../../packages/ui/src/style'
import '../../../packages/ai/src/style'
import { FitAiBubbleList } from '../../../packages/ai/src/bubble-list/index'
import type { FitAiBubbleListProps } from '../../../packages/ai/src/bubble-list/types'
import type { FitAiMessage } from '../../../packages/ai/src/types'
import { makeVariableHeightMessages } from './bubble-list-perf-data'

declare global {
  interface Window {
    __FIT_BUBBLE_PERF_READY__?: boolean
    __FIT_BUBBLE_PERF_RUN__?: (scenario: string) => Promise<number>
    __FIT_BUBBLE_PERF_LAST_DETAIL__?: Record<string, unknown>
  }
}

const BATCH_SIZE = 50
const STREAM_UPDATES = 100
const SCROLL_STEPS = 120
const SCROLL_FRAMES = 60
const SCROLL_STREAM_FRAMES = 30
const messageCache = new Map<number, FitAiMessage[]>()

function assertCondition(condition: boolean, label: string): asserts condition {
  if (!condition) throw new Error(`${label} 自检失败`)
}

function messagesFor(count: number): FitAiMessage[] {
  let messages = messageCache.get(count)
  if (!messages) {
    messages = makeVariableHeightMessages(count)
    messageCache.set(count, messages)
  }
  return messages
}

function mountList(items: FitAiMessage[], extra: Partial<FitAiBubbleListProps> = {}) {
  const host = document.createElement('div')
  host.style.cssText = 'width: 560px; height: 400px;'
  document.body.appendChild(host)
  const app = createVaporApp(FitAiBubbleList, { items, ...extra })
  const start = performance.now()
  app.mount(host)
  return { host, app, start }
}

function scrollerOf(host: HTMLElement): HTMLDivElement {
  const el = host.querySelector('.fit-ai-bubble-list__scroll')
  assertCondition(el !== null, '滚动容器存在')
  return el as HTMLDivElement
}

function nextFrame(): Promise<number> {
  return new Promise((resolve) => {
    requestAnimationFrame((time) => resolve(time))
  })
}

async function waitForItems(host: HTMLElement, expected: number): Promise<number> {
  let frames = 0
  while (host.querySelectorAll('.fit-ai-bubble-list__item').length < expected) {
    frames += 1
    assertCondition(frames < 2000, `分批渲染在 ${frames} 帧内完成`)
    await nextFrame()
    await nextTick()
  }
  return frames
}

function setDetail(detail: Record<string, unknown>): void {
  window.__FIT_BUBBLE_PERF_LAST_DETAIL__ = detail
}

async function runMountSync(count: number): Promise<number> {
  const items = messagesFor(count)
  const { host, app, start } = mountList(items)
  await nextTick()
  const elapsed = performance.now() - start
  const lis = host.querySelectorAll('.fit-ai-bubble-list__item')
  assertCondition(lis.length === count, `mount-sync-${count} 列表项数量`)
  assertCondition(
    host.querySelectorAll('.fit-ai-bubble').length === count,
    `mount-sync-${count} 气泡数量`,
  )
  const scroller = scrollerOf(host)
  setDetail({
    items: lis.length,
    domNodes: host.querySelectorAll('*').length,
    scrollHeight: scroller.scrollHeight,
  })
  app.unmount()
  host.remove()
  return elapsed
}

async function runMountBatchFirst(count: number): Promise<number> {
  const items = messagesFor(count)
  const { host, app, start } = mountList(items, { renderBatchSize: BATCH_SIZE })
  await nextTick()
  const elapsed = performance.now() - start
  const rendered = host.querySelectorAll('.fit-ai-bubble-list__item').length
  assertCondition(
    rendered === Math.min(BATCH_SIZE, count),
    `mount-batch-first-${count} 首批渲染数量（实际 ${rendered}）`,
  )
  setDetail({ batchSize: BATCH_SIZE, rendered, total: count })
  app.unmount()
  host.remove()
  return elapsed
}

async function runMountBatchTotal(count: number): Promise<number> {
  const items = messagesFor(count)
  const { host, app, start } = mountList(items, { renderBatchSize: BATCH_SIZE })
  await nextTick()
  const firstBatchMs = performance.now() - start
  const frames = await waitForItems(host, count)
  const totalMs = performance.now() - start
  assertCondition(
    host.querySelectorAll('.fit-ai-bubble-list__item').length === count,
    `mount-batch-total-${count} 最终渲染数量`,
  )
  setDetail({
    batchSize: BATCH_SIZE,
    firstBatchMs,
    totalMs,
    frames,
    domNodes: host.querySelectorAll('*').length,
  })
  app.unmount()
  host.remove()
  return totalMs
}

async function runStreamUpdate(count: number): Promise<number> {
  const items = reactive(makeVariableHeightMessages(count))
  const { host, app } = mountList(items)
  await nextTick()
  const beforeLis = host.querySelectorAll<HTMLElement>('.fit-ai-bubble-list__item')
  const lastLi = beforeLis[beforeLis.length - 1]
  assertCondition(lastLi !== undefined, `stream-update-${count} 末条列表项存在`)
  const last = items[items.length - 1]
  assertCondition(last !== undefined, `stream-update-${count} 末条消息存在`)
  const start = performance.now()
  for (let i = 0; i < STREAM_UPDATES; i++) {
    last.content += ` 增量${i + 1}`
    await nextTick()
  }
  const elapsed = performance.now() - start
  const afterLis = host.querySelectorAll<HTMLElement>('.fit-ai-bubble-list__item')
  assertCondition(afterLis[afterLis.length - 1] === lastLi, `stream-update-${count} 节点身份保持`)
  assertCondition(
    lastLi?.textContent?.includes(`增量${STREAM_UPDATES}`) === true,
    `stream-update-${count} 末条增量内容`,
  )
  setDetail({
    updates: STREAM_UPDATES,
    msPerUpdate: elapsed / STREAM_UPDATES,
    nodeIdentity: true,
  })
  app.unmount()
  host.remove()
  return elapsed
}

async function runAppend(count: number): Promise<number> {
  const items = reactive(makeVariableHeightMessages(count))
  const { host, app } = mountList(items)
  await nextTick()
  const firstBefore = host.querySelector('.fit-ai-bubble-list__item')
  const start = performance.now()
  items.push({
    id: `append-${count + 1}`,
    role: 'assistant',
    content: '追加的新消息',
    status: 'completed',
  })
  await nextTick()
  const elapsed = performance.now() - start
  const lis = host.querySelectorAll('.fit-ai-bubble-list__item')
  assertCondition(lis.length === count + 1, `append-${count} 列表项数量`)
  assertCondition(lis[0] === firstBefore, `append-${count} 既有节点身份保持`)
  setDetail({ items: lis.length, nodeIdentity: true })
  app.unmount()
  host.remove()
  return elapsed
}

async function runPrependAnchor(count: number): Promise<number> {
  const items = reactive(makeVariableHeightMessages(count))
  const { host, app } = mountList(items)
  await nextTick()
  const scroller = scrollerOf(host)
  // 关闭浏览器原生滚动锚定，单独测量组件显式补偿（优化前应出现锚点偏移）
  scroller.style.overflowAnchor = 'none'
  const maxScroll = Math.max(0, scroller.scrollHeight - scroller.clientHeight)
  scroller.scrollTop = Math.floor(maxScroll / 2)
  scroller.dispatchEvent(new Event('scroll'))
  await nextTick()
  const lis = Array.from(scroller.querySelectorAll<HTMLElement>('.fit-ai-bubble-list__item'))
  const scrollerTop = scroller.getBoundingClientRect().top
  const anchor = lis.find((li) => li.getBoundingClientRect().bottom > scrollerTop + 0.5) ?? lis[0]
  assertCondition(anchor !== undefined, `prepend-anchor-${count} 锚点存在`)
  const beforeTop = anchor.getBoundingClientRect().top - scrollerTop
  const scrollTopBefore = scroller.scrollTop
  const older = makeVariableHeightMessages(50, 0, 'old')
  const start = performance.now()
  items.unshift(...older)
  await nextTick()
  const elapsed = performance.now() - start
  const afterTop = anchor.getBoundingClientRect().top - scrollerTop
  const anchorDelta = afterTop - beforeTop
  setDetail({
    prepended: older.length,
    scrollTopBefore,
    scrollTopAfter: scroller.scrollTop,
    anchorDeltaPx: Math.round(anchorDelta * 100) / 100,
    anchorPreserved: Math.abs(anchorDelta) <= 1,
    hasNewButton: host.querySelector('.fit-ai-bubble-list__new') !== null,
  })
  app.unmount()
  host.remove()
  return elapsed
}

async function runScrollStep(count: number): Promise<number> {
  const items = messagesFor(count)
  const { host, app } = mountList(items)
  await nextTick()
  const scroller = scrollerOf(host)
  const maxScroll = Math.max(0, scroller.scrollHeight - scroller.clientHeight)
  const lis = Array.from(scroller.querySelectorAll<HTMLElement>('.fit-ai-bubble-list__item'))
  assertCondition(lis.length === count, `scroll-step-${count} 列表项数量`)
  const start = performance.now()
  for (let i = 0; i < SCROLL_STEPS; i++) {
    scroller.scrollTop = (maxScroll * ((i * 37) % SCROLL_STEPS)) / (SCROLL_STEPS - 1)
    lis[(i * 53) % lis.length]?.getBoundingClientRect()
    scroller.getBoundingClientRect()
  }
  const elapsed = performance.now() - start
  setDetail({
    steps: SCROLL_STEPS,
    msPerStep: elapsed / SCROLL_STEPS,
    maxScroll,
    items: lis.length,
  })
  app.unmount()
  host.remove()
  return elapsed / SCROLL_STEPS
}

async function runScrollFrames(count: number): Promise<number> {
  const items = messagesFor(count)
  const { host, app } = mountList(items)
  await nextTick()
  const scroller = scrollerOf(host)
  const maxScroll = Math.max(0, scroller.scrollHeight - scroller.clientHeight)
  assertCondition(maxScroll > 0, `scroll-frames-${count} 可滚动`)
  scroller.scrollTop = 0
  await nextFrame()
  const intervals: number[] = []
  let prev = await nextFrame()
  for (let i = 1; i <= SCROLL_FRAMES; i++) {
    scroller.scrollTop = (maxScroll * i) / SCROLL_FRAMES
    const now = await nextFrame()
    intervals.push(now - prev)
    prev = now
  }
  const sorted = [...intervals].sort((a, b) => a - b)
  const avg = intervals.reduce((sum, value) => sum + value, 0) / intervals.length
  const p95 = sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1)] ?? 0
  const max = sorted[sorted.length - 1] ?? 0
  setDetail({
    frames: SCROLL_FRAMES,
    avgFrameMs: Math.round(avg * 100) / 100,
    p95FrameMs: Math.round(p95 * 100) / 100,
    maxFrameMs: Math.round(max * 100) / 100,
    items: count,
    domNodes: host.querySelectorAll('*').length,
  })
  app.unmount()
  host.remove()
  return avg
}

async function runScrollStream(count: number): Promise<number> {
  const items = reactive(makeVariableHeightMessages(count))
  const { host, app } = mountList(items)
  await nextTick()
  const scroller = scrollerOf(host)
  const maxScroll = Math.max(0, scroller.scrollHeight - scroller.clientHeight)
  const baseScroll = Math.floor(maxScroll / 2)
  scroller.scrollTop = baseScroll
  scroller.dispatchEvent(new Event('scroll'))
  await nextTick()
  const last = items[items.length - 1]
  assertCondition(last !== undefined, `scroll-stream-${count} 末条消息存在`)
  const intervals: number[] = []
  let prev = await nextFrame()
  for (let i = 1; i <= SCROLL_STREAM_FRAMES; i++) {
    last.content += ` 流式增量${i}`
    scroller.scrollTop = Math.min(maxScroll, baseScroll + i * 20)
    const now = await nextFrame()
    intervals.push(now - prev)
    prev = now
  }
  const sorted = [...intervals].sort((a, b) => a - b)
  const avg = intervals.reduce((sum, value) => sum + value, 0) / intervals.length
  const p95 = sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1)] ?? 0
  const max = sorted[sorted.length - 1] ?? 0
  setDetail({
    frames: SCROLL_STREAM_FRAMES,
    avgFrameMs: Math.round(avg * 100) / 100,
    p95FrameMs: Math.round(p95 * 100) / 100,
    maxFrameMs: Math.round(max * 100) / 100,
    items: count,
    domNodes: host.querySelectorAll('*').length,
  })
  app.unmount()
  host.remove()
  return avg
}

async function runScenario(scenario: string): Promise<number> {
  const parts = scenario.split('-')
  const count = Number(parts[parts.length - 1])
  assertCondition(Number.isInteger(count) && count > 0, `场景消息数合法：${scenario}`)
  if (scenario.startsWith('mount-sync-')) return runMountSync(count)
  if (scenario.startsWith('mount-batch-first-')) return runMountBatchFirst(count)
  if (scenario.startsWith('mount-batch-total-')) return runMountBatchTotal(count)
  if (scenario.startsWith('stream-update-')) return runStreamUpdate(count)
  if (scenario.startsWith('append-')) return runAppend(count)
  if (scenario.startsWith('prepend-anchor-')) return runPrependAnchor(count)
  if (scenario.startsWith('scroll-step-')) return runScrollStep(count)
  if (scenario.startsWith('scroll-frames-')) return runScrollFrames(count)
  if (scenario.startsWith('scroll-stream-')) return runScrollStream(count)
  throw new Error(`未知 BubbleList 性能场景：${scenario}`)
}

async function main(): Promise<void> {
  const style = document.createElement('style')
  style.textContent =
    '*, *::before, *::after { animation: none !important; transition: none !important; }'
  document.head.appendChild(style)
  await document.fonts.ready
  window.__FIT_BUBBLE_PERF_RUN__ = runScenario
  window.__FIT_BUBBLE_PERF_READY__ = true
}

void main()
