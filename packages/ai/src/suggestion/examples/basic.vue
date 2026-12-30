<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitAiSuggestion } from '../index'
import type { FitAiSuggestionItem } from '../types'

const items: FitAiSuggestionItem[] = [
  { id: 's1', label: '总结要点' },
  { id: 's2', label: '翻译成英文', description: '保留专业术语' },
  { id: 's3', label: '润色文案', disabled: true },
  { id: 's4', label: '列出下一步行动项', description: '按优先级排序' },
]

const selected = ref('')

function onSelect(item: FitAiSuggestionItem) {
  selected.value = item.id
}
</script>

<template>
  <div class="suggestion-example">
    <FitAiSuggestion :items="items" data-testid="suggestion-basic" @select="onSelect" />
    <span class="suggestion-example__state" data-testid="suggestion-basic-state">{{
      selected
    }}</span>
    <FitAiSuggestion :items="items" size="sm" label="小尺寸推荐" data-testid="suggestion-sm" />
    <FitAiSuggestion :items="items" size="lg" label="大尺寸推荐" data-testid="suggestion-lg" />
  </div>
</template>

<style>
.suggestion-example {
  display: grid;
  grid-template-columns: minmax(0, 560px);
  gap: var(--fit-space-12);
  align-items: start;
}
.suggestion-example__state {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}
</style>
