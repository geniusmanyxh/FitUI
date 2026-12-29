<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitAiActions } from '../index'
import type { FitAiFeedback } from '../types'

const content = 'FitUI 2.0 的消息操作条：复制、重试、赞/踩反馈。'
const feedback = ref<FitAiFeedback | null>(null)
const log = ref('')

function onCopy(payload: { text: string; ok: boolean }) {
  log.value = `copy:${payload.ok}`
}

function onRetry() {
  log.value = 'retry'
}

function onFeedback(value: FitAiFeedback | null) {
  log.value = `feedback:${value ?? 'none'}`
}
</script>

<template>
  <div class="actions-example">
    <FitAiActions
      v-model:feedback="feedback"
      :content="content"
      label="基础消息操作"
      data-testid="actions-basic"
      @copy="onCopy"
      @retry="onRetry"
      @feedback="onFeedback"
    />
    <span class="actions-example__state" data-testid="actions-basic-state">{{ log }}</span>
    <FitAiActions :content="content" size="sm" label="小尺寸操作" data-testid="actions-sm" />
    <FitAiActions :content="content" size="lg" label="大尺寸操作" data-testid="actions-lg" />
    <FitAiActions :content="content" disabled label="禁用操作" data-testid="actions-disabled" />
    <FitAiActions
      :content="content"
      :copyable="false"
      :retryable="false"
      label="仅反馈操作"
      data-testid="actions-feedback-only"
    />
  </div>
</template>

<style>
.actions-example {
  display: grid;
  grid-template-columns: minmax(0, 560px);
  gap: var(--fit-space-12);
  align-items: start;
}
.actions-example__state {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}
</style>
