<script setup lang="ts" vapor>
// A03 分片：FitAiBubbleList / FitAiChat 展示矩阵（列表 × 状态 × 明暗）。
// 静态摆拍无计时器：长列表初始自动落底；「新消息」按钮交互态由 e2e 覆盖，不入基准。
// 主题由外层 app.vue 驱动；fit-ai 经相对路径直连源码（a02 先例）。
import { ref } from 'vue'
import { FitAiBubbleList } from '../../../../../packages/ai/src/bubble-list'
import { FitAiChat } from '../../../../../packages/ai/src/chat'
import type { FitAiMessage, FitAiPrompt } from '../../../../../packages/ai/src/types'

const mixed: FitAiMessage[] = [
  { id: 'sys', role: 'system', content: '会话开始', status: 'completed' },
  { id: 'u1', role: 'user', content: '介绍一下 FitUI。', status: 'completed' },
  {
    id: 'a1',
    role: 'assistant',
    content: 'FitUI 是 **Vue 3.6 Vapor** 组件库。',
    status: 'completed',
  },
  { id: 'a2', role: 'assistant', content: '流式增量输出中', status: 'streaming' },
  { id: 'a3', role: 'assistant', content: '', status: 'pending' },
  { id: 'a4', role: 'assistant', content: '生成失败示例', status: 'error' },
  { id: 'a5', role: 'assistant', content: '已取消示例', status: 'cancelled' },
]

const longList: FitAiMessage[] = Array.from({ length: 30 }, (_, i) => ({
  id: `h${i}`,
  role: i % 2 === 0 ? 'user' : 'assistant',
  content: `第 ${i + 1} 条历史消息`,
  status: 'completed',
}))

const chatItems = ref<FitAiMessage[]>([
  { id: 'c-hello', role: 'assistant', content: '你好，这里是会话布局。', status: 'completed' },
  { id: 'c-u1', role: 'user', content: '布局高度受控吗？', status: 'completed' },
  {
    id: 'c-a1',
    role: 'assistant',
    content: '受控：消息区容器内滚动，页面不整体溢出。',
    status: 'completed',
  },
])
const chatPrompts: FitAiPrompt[] = [
  { id: 'g-summary', label: '总结要点', content: '请总结要点：' },
  { id: 'g-translate', label: '翻译成英文', content: '请翻译成英文：' },
]
const draft = ref('')
let seed = 0
function onSubmit(text: string) {
  chatItems.value.push({ id: `g-u-${++seed}`, role: 'user', content: text, status: 'completed' })
  chatItems.value.push({
    id: `g-a-${seed}`,
    role: 'assistant',
    content: `收到：${text}`,
    status: 'completed',
  })
  draft.value = ''
}
function onPromptSelect(item: FitAiPrompt) {
  draft.value = item.content
}
</script>

<template>
  <div data-testid="gallery-a03">
    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">BubbleList 角色 × 状态</h2>
      <div class="a03-list-panel">
        <FitAiBubbleList :items="mixed" label="画廊混合状态列表" />
      </div>
    </section>

    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">BubbleList 长列表（自动落底）</h2>
      <div class="a03-list-panel">
        <FitAiBubbleList :items="longList" label="画廊长列表" />
      </div>
    </section>

    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">Chat 会话布局</h2>
      <FitAiChat
        v-model="draft"
        class="a03-chat-panel"
        :items="chatItems"
        :prompts="chatPrompts"
        label="画廊会话"
        data-testid="gallery-chat"
        @submit="onSubmit"
        @prompt-select="onPromptSelect"
      />
    </section>
  </div>
</template>

<style>
.a03-list-panel {
  height: 240px;
  max-width: 560px;
  border: var(--fit-border-width) solid var(--fit-color-border);
  border-radius: var(--fit-radius-card);
  background: var(--fit-color-bg-page);
}
.a03-chat-panel {
  height: 360px;
  max-width: 560px;
}
</style>
