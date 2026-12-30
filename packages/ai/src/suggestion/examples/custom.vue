<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitAiSuggestion } from '../index'
import type { FitAiSuggestionItem } from '../types'

const items: FitAiSuggestionItem[] = [
  { id: 'c1', label: '生成周报', description: '汇总本周进展与风险' },
  { id: 'c2', label: '代码评审', description: '检查边界与可维护性' },
  { id: 'c3', label: '暂不可用', disabled: true },
]

const selected = ref('')

function onSelect(item: FitAiSuggestionItem) {
  selected.value = item.id
}
</script>

<template>
  <div class="suggestion-custom-example">
    <FitAiSuggestion
      :items="items"
      label="自定义推荐"
      data-testid="suggestion-custom"
      @select="onSelect"
    >
      <template #item="{ item, index, disabled }">
        <span class="suggestion-custom-example__index" aria-hidden="true">{{ index + 1 }}</span>
        <span class="suggestion-custom-example__label">{{ item.label }}</span>
        <span v-if="item.description" class="suggestion-custom-example__desc">{{
          item.description
        }}</span>
        <span v-if="disabled" class="suggestion-custom-example__tag">禁用</span>
      </template>
    </FitAiSuggestion>
    <span class="suggestion-custom-example__state" data-testid="suggestion-custom-state">{{
      selected
    }}</span>
    <FitAiSuggestion :items="[]" label="空推荐" data-testid="suggestion-empty">
      <template #empty>
        <span class="suggestion-custom-example__empty">暂无推荐操作</span>
      </template>
    </FitAiSuggestion>
  </div>
</template>

<style>
.suggestion-custom-example {
  display: grid;
  grid-template-columns: minmax(0, 560px);
  gap: var(--fit-space-12);
  align-items: start;
}
.suggestion-custom-example .fit-ai-suggestion__item {
  flex-direction: row;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--fit-space-8);
}
.suggestion-custom-example__index {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  width: var(--fit-icon-size-20);
  height: var(--fit-icon-size-20);
  border-radius: var(--fit-radius-pill);
  background: color-mix(in srgb, var(--fit-color-primary) 12%, var(--fit-color-bg-surface));
  color: var(--fit-color-primary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
  font-weight: var(--fit-font-weight-medium);
}
.suggestion-custom-example__label {
  color: var(--fit-color-text-primary);
  font-weight: var(--fit-font-weight-medium);
}
.suggestion-custom-example__desc {
  flex-basis: 100%;
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}
.suggestion-custom-example__tag {
  padding: 0 var(--fit-space-8);
  border-radius: var(--fit-radius-pill);
  background: color-mix(in srgb, var(--fit-color-danger) 12%, var(--fit-color-bg-surface));
  color: var(--fit-color-danger);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}
.suggestion-custom-example__empty {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}
.suggestion-custom-example__state {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}
</style>
