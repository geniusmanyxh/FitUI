<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitAiActions } from '../index'
import type { FitAiFeedback } from '../types'

const feedback = ref<FitAiFeedback | null>(null)
const preset = ref<FitAiFeedback | null>('up')
const log = ref('')

function onFeedback(value: FitAiFeedback | null) {
  log.value = value ?? 'null'
}
</script>

<template>
  <div class="actions-feedback-example">
    <FitAiActions
      v-model:feedback="feedback"
      content="点击赞/踩切换反馈，再次点击当前项取消。"
      label="反馈操作"
      data-testid="actions-feedback"
      @feedback="onFeedback"
    />
    <div class="actions-feedback-example__row">
      <span class="actions-feedback-example__label">当前反馈</span>
      <code data-testid="actions-feedback-value">{{ feedback ?? 'none' }}</code>
      <span class="actions-feedback-example__label">事件</span>
      <code data-testid="actions-feedback-state">{{ log }}</code>
    </div>
    <FitAiActions
      v-model:feedback="preset"
      content="预设已点赞状态。"
      :copyable="false"
      :retryable="false"
      label="预设反馈"
      data-testid="actions-feedback-preset"
    />
  </div>
</template>

<style>
.actions-feedback-example {
  display: grid;
  grid-template-columns: minmax(0, 560px);
  gap: var(--fit-space-12);
  align-items: start;
}
.actions-feedback-example__row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--fit-space-8);
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}
.actions-feedback-example__label {
  color: var(--fit-color-text-secondary);
}
.actions-feedback-example code {
  color: var(--fit-color-text-primary);
  font-family: var(--fit-font-family-code);
}
</style>
