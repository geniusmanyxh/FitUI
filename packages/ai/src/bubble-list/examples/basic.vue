<script setup lang="ts" vapor>
// 基础受控列表：角色 × 状态静态展示，容器固定高度、内部滚动，初始自动落底。
import { FitAiBubbleList } from '../index'
import type { FitAiMessage } from '../../types'

const items: FitAiMessage[] = [
  { id: 'sys', role: 'system', content: '会话开始', status: 'completed' },
  { id: 'u1', role: 'user', content: '帮我介绍一下 FitUI。', status: 'completed' },
  {
    id: 'a1',
    role: 'assistant',
    content: 'FitUI 是一套 **Vue 3.6 Vapor** 组件库，AI 组件独立发包。',
    status: 'completed',
  },
  { id: 'u2', role: 'user', content: '支持流式渲染吗？', status: 'completed' },
  { id: 'a2', role: 'assistant', content: '支持，逐段增量更新', status: 'streaming' },
  { id: 'a3', role: 'assistant', content: '', status: 'pending' },
  { id: 'a4', role: 'assistant', content: '这条生成失败', status: 'error' },
  { id: 'a5', role: 'assistant', content: '这条被取消', status: 'cancelled' },
]
</script>

<template>
  <div class="bubble-list-basic-example" data-testid="bubble-list-basic">
    <FitAiBubbleList :items="items" label="基础消息列表" />
  </div>
</template>

<style>
.bubble-list-basic-example {
  height: 320px;
  max-width: 560px;
  border: var(--fit-border-width) solid var(--fit-color-border);
  border-radius: var(--fit-radius-card);
  background: var(--fit-color-bg-page);
}
</style>
