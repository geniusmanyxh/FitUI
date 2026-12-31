<script setup lang="ts" vapor>
// 长会话历史加载演示：滚动接近顶部触发 load-history，模拟异步前插历史消息；
// 组件锚定原首条可见消息保持阅读位置；可模拟失败并通过重试按钮恢复。
import { onScopeDispose, ref } from 'vue'
import { FitAiBubbleList } from '../index'
import type { FitAiMessage } from '../../types'

const PAGE_SIZE = 10
const LOAD_DELAY = 500

function makeMessage(n: number): FitAiMessage {
  const extra = n % 3 === 0 ? '\n\n补充说明：可变高度消息用于验证前插后的阅读位置保持。' : ''
  return {
    id: `history-m${n}`,
    role: n % 2 === 0 ? 'user' : 'assistant',
    content: `第 ${n} 条历史消息：长会话向上加载历史，历史前插后保持原有阅读位置。${extra}`,
    status: 'completed',
  }
}

const items = ref<FitAiMessage[]>(
  Array.from({ length: PAGE_SIZE }, (_, index) => makeMessage(21 + index)),
)
const hasMore = ref(true)
const loadingHistory = ref(false)
const historyError = ref(false)
const failNext = ref(false)
const following = ref(true)
let nextPageEnd = 20
let seed = 30
let timer: ReturnType<typeof setTimeout> | undefined
let disposed = false

onScopeDispose(() => {
  disposed = true
  if (timer !== undefined) {
    clearTimeout(timer)
    timer = undefined
  }
})

function loadHistory(): void {
  if (!hasMore.value || loadingHistory.value) return
  loadingHistory.value = true
  historyError.value = false
  const end = nextPageEnd
  timer = setTimeout(() => {
    timer = undefined
    if (disposed) return
    if (failNext.value) {
      failNext.value = false
      loadingHistory.value = false
      historyError.value = true
      return
    }
    const older = Array.from({ length: PAGE_SIZE }, (_, index) =>
      makeMessage(end - PAGE_SIZE + 1 + index),
    )
    items.value.unshift(...older)
    nextPageEnd = end - PAGE_SIZE
    if (nextPageEnd <= 0) hasMore.value = false
    loadingHistory.value = false
  }, LOAD_DELAY)
}

function toggleFailNext(): void {
  failNext.value = !failNext.value
}

function addMessage(): void {
  seed += 1
  items.value.push({
    id: `history-new-${seed}`,
    role: 'assistant',
    content: `新消息 ${seed}：上滚暂停跟随后到达，点击「新消息」按钮回到底部。`,
    status: 'completed',
  })
}
</script>

<template>
  <div class="bubble-list-history-example">
    <div class="bubble-list-history-example__actions">
      <button
        type="button"
        class="bubble-list-history-example__btn"
        :aria-pressed="failNext ? 'true' : 'false'"
        data-testid="bubble-list-history-fail"
        @click="toggleFailNext"
      >
        下一次加载失败
      </button>
      <button
        type="button"
        class="bubble-list-history-example__btn"
        data-testid="bubble-list-history-add"
        @click="addMessage"
      >
        添加新消息
      </button>
      <span class="bubble-list-history-example__state">
        跟随：<code data-testid="bubble-list-history-following">{{
          following ? 'following' : 'paused'
        }}</code>
        条数：<code data-testid="bubble-list-history-count">{{ items.length }}</code> 更多：<code
          data-testid="bubble-list-history-more"
          >{{ hasMore ? 'yes' : 'no' }}</code
        >
      </span>
    </div>
    <div class="bubble-list-history-example__panel" data-testid="bubble-list-history">
      <FitAiBubbleList
        :items="items"
        :has-more="hasMore"
        :loading-history="loadingHistory"
        :history-error="historyError"
        label="历史加载消息列表"
        @follow-change="following = $event"
        @load-history="loadHistory"
      />
    </div>
  </div>
</template>

<style>
.bubble-list-history-example {
  display: grid;
  gap: var(--fit-space-12);
  max-width: 560px;
}
.bubble-list-history-example__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--fit-space-8);
}
.bubble-list-history-example__btn {
  box-sizing: border-box;
  height: var(--fit-control-height-sm);
  padding: 0 var(--fit-space-12);
  border: var(--fit-border-width) solid var(--fit-color-border-control);
  border-radius: var(--fit-radius-md);
  background: var(--fit-color-bg-surface);
  color: var(--fit-color-text-primary);
  font-family: inherit;
  font-size: var(--fit-font-size-aux);
  cursor: pointer;
}
.bubble-list-history-example__btn:hover {
  border-color: var(--fit-color-primary-hover);
}
.bubble-list-history-example__btn:focus-visible {
  outline: var(--fit-focus-ring-width) solid var(--fit-color-primary);
  outline-offset: var(--fit-focus-ring-offset);
}
.bubble-list-history-example__btn[aria-pressed='true'] {
  border-color: var(--fit-color-danger);
  color: var(--fit-color-danger);
}
.bubble-list-history-example__state {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-font-size-aux);
  line-height: var(--fit-line-height-aux);
}
.bubble-list-history-example__state code {
  color: var(--fit-color-text-primary);
  font-family: var(--fit-font-family-code);
}
.bubble-list-history-example__panel {
  height: 320px;
  border: var(--fit-border-width) solid var(--fit-color-border);
  border-radius: var(--fit-radius-card);
  background: var(--fit-color-bg-page);
}
</style>
