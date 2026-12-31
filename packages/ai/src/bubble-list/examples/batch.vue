<script setup lang="ts" vapor>
// 大规模消息列表分批渲染演示：renderBatchSize=30，初始仅渲染末尾 30 条，
// 更早消息按帧补全并保持底部跟随；「重新分批渲染」用于观察补全过程。
import { nextTick, onScopeDispose, ref } from 'vue'
import { FitAiBubbleList } from '../index'
import type { FitAiMessage } from '../../types'

const BATCH_SIZE = 30
const TOTAL = 240

function makeMessage(n: number): FitAiMessage {
  const extra = n % 4 === 0 ? '\n\n补充段落：可变高度内容，用于观察大规模列表滚动表现。' : ''
  return {
    id: `batch-m${n}`,
    role: n % 2 === 0 ? 'user' : 'assistant',
    content: `第 ${n} 条消息：长会话分批渲染示例，初始渲染末尾 ${BATCH_SIZE} 条。${extra}`,
    status: 'completed',
  }
}

const items: FitAiMessage[] = Array.from({ length: TOTAL }, (_, index) => makeMessage(index + 1))
const mounted = ref(true)
const following = ref(true)
let disposed = false

onScopeDispose(() => {
  disposed = true
})

function remount(): void {
  mounted.value = false
  void nextTick(() => {
    if (!disposed) mounted.value = true
  })
}
</script>

<template>
  <div class="bubble-list-batch-example">
    <div class="bubble-list-batch-example__actions">
      <button
        type="button"
        class="bubble-list-batch-example__btn"
        data-testid="bubble-list-batch-remount"
        @click="remount"
      >
        重新分批渲染
      </button>
      <span class="bubble-list-batch-example__state">
        总量：<code>{{ TOTAL }}</code> 批量：<code>{{ BATCH_SIZE }}</code> 跟随：<code
          data-testid="bubble-list-batch-following"
          >{{ following ? 'following' : 'paused' }}</code
        >
      </span>
    </div>
    <div class="bubble-list-batch-example__panel" data-testid="bubble-list-batch">
      <FitAiBubbleList
        v-if="mounted"
        :items="items"
        :render-batch-size="BATCH_SIZE"
        label="分批渲染消息列表"
        @follow-change="following = $event"
      />
    </div>
  </div>
</template>

<style>
.bubble-list-batch-example {
  display: grid;
  gap: var(--fit-space-12);
  max-width: 560px;
}
.bubble-list-batch-example__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--fit-space-8);
}
.bubble-list-batch-example__btn {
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
.bubble-list-batch-example__btn:hover {
  border-color: var(--fit-color-primary-hover);
}
.bubble-list-batch-example__btn:focus-visible {
  outline: var(--fit-focus-ring-width) solid var(--fit-color-primary);
  outline-offset: var(--fit-focus-ring-offset);
}
.bubble-list-batch-example__state {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-font-size-aux);
  line-height: var(--fit-line-height-aux);
}
.bubble-list-batch-example__state code {
  color: var(--fit-color-text-primary);
  font-family: var(--fit-font-family-code);
}
.bubble-list-batch-example__panel {
  height: 320px;
  border: var(--fit-border-width) solid var(--fit-color-border);
  border-radius: var(--fit-radius-card);
  background: var(--fit-color-bg-page);
}
</style>
