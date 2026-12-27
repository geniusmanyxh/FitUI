<script setup lang="ts" vapor>
import { ref } from 'vue'
import FitAiBubbleList from '../bubble-list.vue'
import type { FitAiMessage } from '../../types'

// 测试宿主：经模板 ref 驱动 FitAiBubbleList 的 defineExpose（scrollToBottom）
const target = ref<{ scrollToBottom: () => void } | null>(null)
const items: FitAiMessage[] = [
  { id: 'a', role: 'assistant', content: '消息 a', status: 'completed' },
]
</script>

<template>
  <FitAiBubbleList ref="target" :items="items" />
  <button class="scroll-trigger" @click="target?.scrollToBottom()">scroll</button>
</template>
