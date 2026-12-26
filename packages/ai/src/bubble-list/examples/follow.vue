<script setup lang="ts" vapor>
// 跟随演示：新消息/流式增量自动滚到底；向上滚动暂停跟随，
// 暂停期间出现「新消息」按钮，点击回底恢复（follow-change 状态外显）。
import { onScopeDispose, reactive, ref } from 'vue'
import { FitAiBubbleList } from '../index'
import type { FitAiMessage } from '../../types'

const FULL = '流式回答逐段追加，跟随开启时列表持续滚动到底部；上滚暂停后出现「新消息」按钮。'

const items = ref<FitAiMessage[]>(
  Array.from({ length: 20 }, (_, i) => ({
    id: `m${i}`,
    role: i % 2 === 0 ? 'user' : 'assistant',
    content: `第 ${i + 1} 条历史消息`,
    status: 'completed',
  })),
)
const following = ref(true)
let seed = 20
let timers: ReturnType<typeof setTimeout>[] = []
let ticker: ReturnType<typeof setInterval> | undefined

function clearAll(): void {
  for (const t of timers) clearTimeout(t)
  timers = []
  clearInterval(ticker)
}
onScopeDispose(clearAll)

function addMessage(): void {
  items.value.push({
    id: `m${++seed}`,
    role: 'assistant',
    content: `新消息 ${seed}`,
    status: 'completed',
  })
}

function streamReply(): void {
  clearAll()
  const reply = reactive<FitAiMessage>({
    id: `m${++seed}`,
    role: 'assistant',
    content: '',
    status: 'pending',
  })
  items.value.push(reply)
  timers.push(
    setTimeout(() => {
      reply.status = 'streaming'
      let cursor = 0
      ticker = setInterval(() => {
        cursor += 2
        reply.content = FULL.slice(0, cursor)
        if (cursor >= FULL.length) {
          clearInterval(ticker)
          reply.status = 'completed'
        }
      }, 60)
    }, 400),
  )
}
</script>

<template>
  <div class="bubble-list-follow-example">
    <div class="bubble-list-follow-example__actions">
      <button
        type="button"
        class="bubble-list-follow-example__btn"
        data-testid="bubble-list-add"
        @click="addMessage"
      >
        添加消息
      </button>
      <button
        type="button"
        class="bubble-list-follow-example__btn"
        data-testid="bubble-list-stream"
        @click="streamReply"
      >
        模拟流式回复
      </button>
      <span class="bubble-list-follow-example__state">
        跟随：<code data-testid="bubble-list-follow-state">{{
          following ? 'following' : 'paused'
        }}</code>
      </span>
    </div>
    <div class="bubble-list-follow-example__panel" data-testid="bubble-list-follow">
      <FitAiBubbleList :items="items" label="跟随消息列表" @follow-change="following = $event" />
    </div>
  </div>
</template>

<style>
.bubble-list-follow-example {
  display: grid;
  gap: var(--fit-space-12);
  max-width: 560px;
}
.bubble-list-follow-example__actions {
  display: flex;
  align-items: center;
  gap: var(--fit-space-8);
}
.bubble-list-follow-example__btn {
  height: var(--fit-control-height-sm);
  padding: 0 var(--fit-space-12);
  border: var(--fit-border-width) solid var(--fit-color-border-control);
  border-radius: var(--fit-radius-md);
  background: var(--fit-color-bg-surface);
  color: var(--fit-color-text-primary);
  font-size: var(--fit-font-size-body);
  cursor: pointer;
}
.bubble-list-follow-example__state {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-font-size-aux);
}
.bubble-list-follow-example__panel {
  height: 320px;
  border: var(--fit-border-width) solid var(--fit-color-border);
  border-radius: var(--fit-radius-card);
  background: var(--fit-color-bg-page);
}
</style>
