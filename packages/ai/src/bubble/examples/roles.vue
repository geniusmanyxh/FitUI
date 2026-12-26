<script setup lang="ts" vapor>
// 角色 × 状态静态矩阵：user 右 / assistant 左 / system 居中；多消息用列表语义。
import { FitAiBubble } from '../index'
import type { FitAiMessage } from '../../types'

const messages: FitAiMessage[] = [
  { id: 'r1', role: 'system', content: '会话已开始', status: 'completed' },
  { id: 'r2', role: 'user', content: '帮我介绍一下 **FitUI**', status: 'completed' },
  {
    id: 'r3',
    role: 'assistant',
    content: 'FitUI 是 Vapor 组件库：\n\n- 语义 tokens 明暗自适应\n- [文档](https://example.com)',
    status: 'completed',
  },
  { id: 'r4', role: 'assistant', content: '', status: 'pending' },
  { id: 'r5', role: 'assistant', content: '正在逐步输出内容', status: 'streaming' },
  { id: 'r6', role: 'assistant', content: '网络中断', status: 'error' },
  { id: 'r7', role: 'assistant', content: '已输出的部分回答', status: 'cancelled' },
]
</script>

<template>
  <div class="bubble-roles-example">
    <ul class="bubble-roles-example__list" data-testid="bubble-roles">
      <li v-for="message in messages" :key="message.id">
        <FitAiBubble :message="message" />
      </li>
    </ul>
  </div>
</template>

<style>
.bubble-roles-example {
  max-width: 560px;
}
.bubble-roles-example__list {
  display: grid;
  gap: var(--fit-space-16);
  margin: 0;
  padding: 0;
  list-style: none;
}
</style>
