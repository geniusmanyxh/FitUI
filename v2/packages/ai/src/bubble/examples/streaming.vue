<script setup lang="ts" vapor>
// 流式受控演示：内联自包含 timer 模拟 pending → streaming → completed / error / cancelled。
// 真实业务由模型请求驱动 message 受控更新，组件本身不发请求。
import { onScopeDispose, ref } from 'vue'
import { FitAiBubble } from '../index'
import type { FitAiMessage } from '../../types'

const FULL = '流式回答逐字追加，光标指示生成中；完成后状态提示消失。'

const message = ref<FitAiMessage>({
  id: 's1',
  role: 'assistant',
  content: '',
  status: 'pending',
})
let timers: ReturnType<typeof setTimeout>[] = []
let ticker: ReturnType<typeof setInterval> | undefined

function clearAll(): void {
  for (const t of timers) clearTimeout(t)
  timers = []
  clearInterval(ticker)
}
onScopeDispose(clearAll)

function run(outcome: 'completed' | 'error' | 'cancelled'): void {
  clearAll()
  message.value = { id: 's1', role: 'assistant', content: '', status: 'pending' }
  timers.push(
    setTimeout(() => {
      message.value = { ...message.value, status: 'streaming' }
      let cursor = 0
      ticker = setInterval(() => {
        cursor += 2
        message.value = { ...message.value, content: FULL.slice(0, cursor) }
        if (outcome !== 'completed' && cursor >= 16) {
          clearInterval(ticker)
          message.value = { ...message.value, status: outcome }
          return
        }
        if (cursor >= FULL.length) {
          clearInterval(ticker)
          message.value = { ...message.value, status: 'completed' }
        }
      }, 60)
    }, 600),
  )
}
</script>

<template>
  <div class="bubble-streaming-example">
    <div class="bubble-streaming-example__actions">
      <button
        type="button"
        class="bubble-streaming-example__btn"
        data-testid="bubble-streaming-start"
        @click="run('completed')"
      >
        模拟完整回答
      </button>
      <button
        type="button"
        class="bubble-streaming-example__btn"
        data-testid="bubble-streaming-error"
        @click="run('error')"
      >
        模拟失败
      </button>
      <button
        type="button"
        class="bubble-streaming-example__btn"
        data-testid="bubble-streaming-cancel"
        @click="run('cancelled')"
      >
        模拟取消
      </button>
    </div>
    <FitAiBubble :message="message" data-testid="bubble-streaming" />
  </div>
</template>

<style>
.bubble-streaming-example {
  display: grid;
  gap: var(--fit-space-16);
  max-width: 560px;
}
.bubble-streaming-example__actions {
  display: flex;
  gap: var(--fit-space-8);
}
.bubble-streaming-example__btn {
  height: var(--fit-control-height-sm);
  padding: 0 var(--fit-space-12);
  border: var(--fit-border-width) solid var(--fit-color-border-control);
  border-radius: var(--fit-radius-md);
  background: var(--fit-color-bg-surface);
  color: var(--fit-color-text-primary);
  font-size: var(--fit-font-size-body);
  cursor: pointer;
}
</style>
