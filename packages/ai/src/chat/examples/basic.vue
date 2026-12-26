<script setup lang="ts" vapor>
// 基础会话布局：默认组合 FitAiBubbleList + FitAiSender，v-model 受控输入，
// 提交即回一条固定回复（无计时器）；流式全链路见 full-chat 示例。
import { ref } from 'vue'
import { FitAiChat } from '../index'
import type { FitAiMessage } from '../../types'

const items = ref<FitAiMessage[]>([
  { id: 'hello', role: 'assistant', content: '你好，输入消息试试会话布局。', status: 'completed' },
])
const input = ref('')
let seed = 0

function onSubmit(text: string) {
  items.value.push({ id: `u-${++seed}`, role: 'user', content: text, status: 'completed' })
  items.value.push({
    id: `a-${seed}`,
    role: 'assistant',
    content: `收到：${text}`,
    status: 'completed',
  })
  input.value = ''
}
</script>

<template>
  <FitAiChat
    v-model="input"
    class="chat-basic-example"
    :items="items"
    label="基础会话"
    data-testid="chat-basic"
    @submit="onSubmit"
  />
</template>

<style>
.chat-basic-example {
  height: 420px;
  max-width: 560px;
}
</style>
