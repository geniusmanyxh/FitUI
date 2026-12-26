<script setup lang="ts" vapor>
// 模拟对话：submit → loading（停止按钮）→ 分段回复；stop 中断并标记 cancelled。
// 仅用公开导出（FitAiSender），模型请求以 setTimeout 模拟，卸载时清理定时器。
import { onUnmounted, ref } from 'vue'
import { FitAiSender } from '../index'

const draft = ref('')
const loading = ref(false)
const log = ref<string[]>([])
const status = ref('idle')
let timer: ReturnType<typeof setTimeout> | undefined

const reply = '你好，我是模拟助手。这是一段分段生成的回复内容，用于演示发送与停止的受控切换。'

function clearTimer() {
  if (timer !== undefined) {
    clearTimeout(timer)
    timer = undefined
  }
}

function stream(index: number) {
  if (index >= reply.length) {
    loading.value = false
    status.value = 'completed'
    return
  }
  timer = setTimeout(() => {
    const last = log.value.length - 1
    log.value[last] = (log.value[last] ?? '') + reply.slice(index, index + 6)
    stream(index + 6)
  }, 120)
}

function onSubmit(value: string) {
  log.value.push(`我：${value}`, '助手：')
  draft.value = ''
  loading.value = true
  status.value = 'streaming'
  stream(0)
}

function onStop() {
  clearTimer()
  loading.value = false
  status.value = 'cancelled'
}

onUnmounted(clearTimer)
</script>

<template>
  <div class="sender-conversation" data-testid="sender-conversation">
    <ul class="sender-conversation__log" data-testid="sender-conversation-log">
      <li v-for="(line, i) in log" :key="i">{{ line }}</li>
    </ul>
    <span data-testid="sender-conversation-status">{{ status }}</span>
    <FitAiSender
      v-model="draft"
      :loading="loading"
      label="对话输入"
      placeholder="发送一条消息试试"
      @submit="onSubmit"
      @stop="onStop"
    />
  </div>
</template>

<style>
.sender-conversation {
  display: grid;
  grid-template-columns: minmax(0, 420px);
  gap: var(--fit-space-12);
  align-items: start;
}

.sender-conversation__log {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: var(--fit-space-4);
}
</style>
