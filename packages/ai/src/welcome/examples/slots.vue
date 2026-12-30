<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitAiSuggestion, type FitAiSuggestionItem } from '../../suggestion'
import { FitAiWelcome } from '../index'

const suggestions: FitAiSuggestionItem[] = [
  { id: 'w1', label: '总结一段长文', description: '提炼关键结论与行动项' },
  { id: 'w2', label: '起草邮件回复', description: '生成礼貌且简洁的回复' },
  { id: 'w3', label: '解释代码逻辑', description: '逐步说明实现思路' },
]

const selected = ref('')

function onSelect(item: FitAiSuggestionItem) {
  selected.value = item.id
}
</script>

<template>
  <div class="welcome-slots-example">
    <FitAiWelcome data-testid="welcome-slots">
      <template #icon>
        <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
          <path
            d="M10 12h28a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4H24l-8 6v-6h-6a4 4 0 0 1-4-4V16a4 4 0 0 1 4-4z"
            fill="none"
            stroke="currentColor"
            stroke-width="2.4"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
          <path
            d="M16 21h16M16 27h10"
            fill="none"
            stroke="currentColor"
            stroke-width="2.4"
            stroke-linecap="round"
          />
        </svg>
      </template>
      <template #title>今天想聊些什么？</template>
      <template #description>选择一个推荐操作，或直接输入你的问题开始对话。</template>
      <FitAiSuggestion
        :items="suggestions"
        label="欢迎推荐操作"
        data-testid="welcome-slots-suggestion"
        @select="onSelect"
      />
    </FitAiWelcome>
    <span class="welcome-slots-example__state" data-testid="welcome-slots-state">{{
      selected
    }}</span>
  </div>
</template>

<style>
.welcome-slots-example {
  display: grid;
  grid-template-columns: minmax(0, 640px);
  gap: var(--fit-space-12);
  align-items: start;
}
.welcome-slots-example .fit-ai-welcome {
  border: var(--fit-border-width) solid var(--fit-color-border);
  border-radius: var(--fit-radius-card);
  background: var(--fit-color-bg-surface);
}
.welcome-slots-example__state {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}
</style>
