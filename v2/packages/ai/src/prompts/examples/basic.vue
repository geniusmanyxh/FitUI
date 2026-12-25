<script setup lang="ts" vapor>
import { ref } from 'vue'
import type { FitAiPrompt } from '../../types'
import { FitAiPrompts } from '../index'

const items: FitAiPrompt[] = [
  { id: 'summary', label: '总结要点', content: '请总结以下内容的要点：' },
  {
    id: 'translate',
    label: '翻译成英文',
    content: '请把以下内容翻译成英文：',
    description: '保留专业术语',
  },
  { id: 'polish', label: '润色文案', content: '请润色以下文案：', disabled: true },
]

const selected = ref('')

function onSelect(item: FitAiPrompt) {
  selected.value = item.content
}
</script>

<template>
  <div class="prompts-example">
    <FitAiPrompts
      :items="items"
      label="快捷提示词"
      data-testid="prompts-basic"
      @select="onSelect"
    />
    <span data-testid="prompts-basic-state">{{ selected }}</span>
    <FitAiPrompts :items="items" size="sm" label="小尺寸提示词" data-testid="prompts-sm" />
    <FitAiPrompts :items="items" size="lg" label="大尺寸提示词" data-testid="prompts-lg" />
  </div>
</template>

<style>
.prompts-example {
  display: grid;
  grid-template-columns: minmax(0, 420px);
  gap: var(--fit-space-12);
  align-items: start;
}
</style>
