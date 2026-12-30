<script setup lang="ts" vapor>
import { computed, nextTick, onMounted, onScopeDispose, ref, useTemplateRef, watch } from 'vue'
import { FitAiBubble } from '../bubble'
import { useFitAiLocale } from '../locale'
import type { FitAiMessageStatus } from '../types'
import type { FitAiBubbleListProps } from './types'

const {
  items,
  label = undefined,
  followThreshold = 24,
  hasMore = false,
  loadingHistory = false,
  historyError = false,
  historyThreshold = 48,
  renderBatchSize = 0,
} = defineProps<FitAiBubbleListProps>()
const { messages } = useFitAiLocale()
const resolvedLabel = computed(() => label ?? messages.value.bubbleList.label)
const emit = defineEmits<{
  'follow-change': [following: boolean]
  'load-history': []
}>()

const scrollerRef = useTemplateRef<HTMLDivElement>('scroller')
// 自动跟随：初始 true；用户上滚超出阈值暂停，回底（≤ 阈值）恢复
const following = ref(true)
// 暂停期间出现新内容：显示「新消息」提示按钮
const hasNew = ref(false)
// 历史加载防重复：触发后需离开顶部阈值或手动点击才可再次触发
const historyRequested = ref(false)

function windowStartFor(length: number, batchSize: number): number {
  return batchSize > 0 && length > batchSize ? length - batchSize : 0
}

// 分批渲染窗口起点（0 表示全部渲染；默认 renderBatchSize=0 保持既有行为）
const renderedStart = ref(windowStartFor(items.length, renderBatchSize))
const visibleItems = computed(() =>
  renderedStart.value > 0 ? items.slice(renderedStart.value) : items,
)

interface AnchorSnapshot {
  el: HTMLElement
  top: number
}

/** 二分查找当前视口内首个可见消息项（消息项按 DOM 顺序纵向排列）。 */
function firstVisibleItemEl(scroller: HTMLDivElement): HTMLElement | null {
  const nodes = scroller.querySelectorAll<HTMLElement>('.fit-ai-bubble-list__item')
  if (nodes.length === 0) return null
  const scrollerTop = scroller.getBoundingClientRect().top
  let low = 0
  let high = nodes.length - 1
  let found = -1
  while (low <= high) {
    const mid = (low + high) >> 1
    const node = nodes[mid]!
    if (node.getBoundingClientRect().bottom > scrollerTop + 0.5) {
      found = mid
      high = mid - 1
    } else {
      low = mid + 1
    }
  }
  return found >= 0 ? nodes[found]! : nodes[0]!
}

function captureAnchor(): AnchorSnapshot | null {
  const scroller = scrollerRef.value
  if (!scroller) return null
  const el = firstVisibleItemEl(scroller)
  if (!el) return null
  return { el, top: el.getBoundingClientRect().top - scroller.getBoundingClientRect().top }
}

/** 按锚点元素的视口位移补偿 scrollTop，使原首条可见消息保持原位置。 */
function restoreAnchor(anchor: AnchorSnapshot | null): void {
  const scroller = scrollerRef.value
  if (!anchor || !scroller || !anchor.el.isConnected) return
  const after = anchor.el.getBoundingClientRect().top - scroller.getBoundingClientRect().top
  const delta = after - anchor.top
  if (delta !== 0) scroller.scrollTop += delta
}

function setFollowing(value: boolean) {
  if (following.value === value) return
  following.value = value
  if (value) hasNew.value = false
  emit('follow-change', value)
}

/** 滚到底并恢复跟随（「新消息」按钮与对外 expose 共用）。 */
function scrollToBottom() {
  const el = scrollerRef.value
  if (!el) return
  el.scrollTop = el.scrollHeight
  historyRequested.value = false
  setFollowing(true)
  hasNew.value = false
}

function emitLoadHistory(): void {
  historyRequested.value = true
  emit('load-history')
}

function onHistoryButtonClick(): void {
  emitLoadHistory()
}

function maybeAutoLoadHistory(el: HTMLDivElement): void {
  if (el.scrollTop > historyThreshold) {
    historyRequested.value = false
    return
  }
  if (!hasMore || loadingHistory || historyError || historyRequested.value) return
  emitLoadHistory()
}

function handleScroll() {
  const el = scrollerRef.value
  if (!el) return
  const distance = el.scrollHeight - el.scrollTop - el.clientHeight
  setFollowing(distance <= followThreshold)
  maybeAutoLoadHistory(el)
}

let cancelBatchFrame: (() => void) | null = null
let pendingBatchAnchor: AnchorSnapshot | null = null
let disposed = false

function cancelScheduledBatch(): void {
  cancelBatchFrame?.()
  cancelBatchFrame = null
}

function revealNextBatch(): void {
  if (disposed || renderedStart.value <= 0) return
  if (!following.value) pendingBatchAnchor = captureAnchor()
  renderedStart.value = Math.max(0, renderedStart.value - renderBatchSize)
}

function scheduleNextBatch(): void {
  if (renderedStart.value <= 0) {
    cancelScheduledBatch()
    return
  }
  if (disposed || cancelBatchFrame !== null) return
  if (typeof requestAnimationFrame === 'function') {
    const id = requestAnimationFrame(() => {
      cancelBatchFrame = null
      revealNextBatch()
    })
    cancelBatchFrame = () => cancelAnimationFrame(id)
  } else {
    const id = setTimeout(() => {
      cancelBatchFrame = null
      revealNextBatch()
    }, 16)
    cancelBatchFrame = () => clearTimeout(id)
  }
}

watch(
  renderedStart,
  () => {
    const el = scrollerRef.value
    if (el) {
      if (following.value) {
        el.scrollTop = el.scrollHeight
      } else if (pendingBatchAnchor) {
        restoreAnchor(pendingBatchAnchor)
      }
      if (el.scrollTop > historyThreshold) historyRequested.value = false
    }
    pendingBatchAnchor = null
    scheduleNextBatch()
  },
  { flush: 'post' },
)

watch(
  () => renderBatchSize,
  (next) => {
    if (next <= 0) {
      if (renderedStart.value !== 0) {
        if (!following.value) pendingBatchAnchor = captureAnchor()
        cancelScheduledBatch()
        renderedStart.value = 0
      }
      return
    }
    if (renderedStart.value === 0 && items.length > next) {
      if (!following.value) pendingBatchAnchor = captureAnchor()
      renderedStart.value = items.length - next
    }
  },
  { flush: 'pre' },
)

interface ListSignature {
  length: number
  firstId: string | undefined
  lastId: string | undefined
  lastContent: string | undefined
  lastStatus: FitAiMessageStatus | undefined
}

function readListSignature(): ListSignature {
  const last = items[items.length - 1]
  return {
    length: items.length,
    firstId: items[0]?.id,
    lastId: last?.id,
    lastContent: last?.content,
    lastStatus: last?.status,
  }
}

let pendingPrepend: { anchor: AnchorSnapshot | null; lastChanged: boolean } | null = null

// 只追踪列表长度、首条 id 与末条消息的 id/content/status：避免深 watch 全量 O(n) 遍历，
// 前插（历史加载）与流式增量/新消息均触发；pre 阶段在 DOM 更新前捕获锚点，post 阶段补偿。
watch(
  readListSignature,
  (next, prev) => {
    const prependedIndex =
      next.length > prev.length && prev.firstId !== undefined && next.firstId !== prev.firstId
        ? items.findIndex((item) => item.id === prev.firstId)
        : -1
    if (prependedIndex > 0) {
      if (renderedStart.value > 0) {
        renderedStart.value = Math.min(items.length, renderedStart.value + prependedIndex)
      }
      const lastChanged =
        prev.lastId !== next.lastId ||
        prev.lastContent !== next.lastContent ||
        prev.lastStatus !== next.lastStatus
      pendingPrepend = {
        anchor: following.value ? null : captureAnchor(),
        lastChanged,
      }
      return
    }
    pendingPrepend = null
    if (
      renderBatchSize > 0 &&
      (next.firstId !== prev.firstId || renderedStart.value >= next.length)
    ) {
      renderedStart.value = windowStartFor(next.length, renderBatchSize)
    }
  },
  { flush: 'pre' },
)

watch(
  readListSignature,
  () => {
    const el = scrollerRef.value
    if (!el) return
    if (pendingPrepend) {
      const { anchor, lastChanged } = pendingPrepend
      pendingPrepend = null
      if (following.value) {
        el.scrollTop = el.scrollHeight
      } else {
        restoreAnchor(anchor)
        if (lastChanged) hasNew.value = true
      }
    } else if (following.value) {
      el.scrollTop = el.scrollHeight
    } else {
      hasNew.value = true
    }
    if (el.scrollTop > historyThreshold) historyRequested.value = false
  },
  { flush: 'post' },
)

onMounted(() => {
  const el = scrollerRef.value
  if (!el) return
  el.addEventListener('scroll', handleScroll, { passive: true })
  onScopeDispose(() => {
    disposed = true
    el.removeEventListener('scroll', handleScroll)
    cancelScheduledBatch()
    pendingPrepend = null
    pendingBatchAnchor = null
  })
  // 初始落底延后一拍：等待布局稳定（jsdom 等无布局环境亦可在挂载后注入几何）
  nextTick(() => {
    if (following.value) el.scrollTop = el.scrollHeight
  })
  scheduleNextBatch()
})

defineExpose({
  /** 滚动到底部并恢复自动跟随。 */
  scrollToBottom,
})
</script>

<template>
  <div class="fit-ai-bubble-list">
    <div
      ref="scroller"
      class="fit-ai-bubble-list__scroll"
      role="log"
      aria-live="polite"
      :aria-label="resolvedLabel"
      tabindex="0"
    >
      <div
        v-if="hasMore"
        class="fit-ai-bubble-list__history"
        :aria-busy="loadingHistory ? 'true' : 'false'"
      >
        <span v-if="loadingHistory" class="fit-ai-bubble-list__history-loading" role="status">{{
          messages.bubbleList.loadingHistory
        }}</span>
        <template v-else>
          <span v-if="historyError" class="fit-ai-bubble-list__history-error" role="alert">{{
            messages.bubbleList.historyError
          }}</span>
          <button
            type="button"
            class="fit-ai-bubble-list__history-button"
            @click="onHistoryButtonClick"
          >
            {{ historyError ? messages.bubbleList.retryHistory : messages.bubbleList.loadHistory }}
          </button>
        </template>
      </div>
      <ul class="fit-ai-bubble-list__list">
        <li v-for="item in visibleItems" :key="item.id" class="fit-ai-bubble-list__item">
          <FitAiBubble :message="item" />
        </li>
      </ul>
    </div>
    <button
      v-if="!following && hasNew"
      type="button"
      class="fit-ai-bubble-list__new"
      @click="scrollToBottom"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M12 5v14m0 0 6-6m-6 6-6-6"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
      {{ messages.bubbleList.newMessages }}
    </button>
  </div>
</template>
