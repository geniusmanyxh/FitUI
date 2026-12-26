<script setup lang="ts" vapor>
import { ref } from 'vue'
import type { FitAiPrompt } from '../../types'
import { FitAiPrompts } from '../index'
import type { FitAiPromptGroup } from '../types'

const groups: FitAiPromptGroup[] = [
  {
    id: 'writing',
    label: '写作',
    items: [
      { id: 'outline', label: '生成大纲', content: '请为以下主题生成大纲：' },
      {
        id: 'continue',
        label: '续写段落',
        content: '请续写以下段落：',
        description: '保持原有语气',
      },
    ],
  },
  {
    id: 'coding',
    label: '编程',
    items: [
      { id: 'review', label: '代码评审', content: '请评审以下代码并给出改进建议：' },
      { id: 'explain', label: '解释代码', content: '请解释以下代码的作用：', disabled: true },
    ],
  },
]

const selected = ref('')

function onSelect(item: FitAiPrompt) {
  selected.value = item.content
}
</script>

<template>
  <div class="prompts-groups-example">
    <FitAiPrompts
      :groups="groups"
      label="分组提示词"
      data-testid="prompts-groups"
      @select="onSelect"
    />
    <span data-testid="prompts-groups-state">{{ selected }}</span>
  </div>
</template>

<style>
.prompts-groups-example {
  display: grid;
  grid-template-columns: minmax(0, 420px);
  gap: var(--fit-space-12);
  align-items: start;
}
</style>
