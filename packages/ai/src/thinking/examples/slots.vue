<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitAiThinking } from '../index'
import type { FitAiThinkingStep } from '../types'

const steps: FitAiThinkingStep[] = [
  { id: 's1', label: '自定义步骤一', status: 'done' },
  { id: 's2', label: '自定义步骤二', status: 'running' },
]
const open = ref(true)
</script>

<template>
  <div class="thinking-slots-example">
    <FitAiThinking
      v-model:open="open"
      title="插槽自定义"
      status="running"
      :steps="steps"
      content="默认摘要会被 default 插槽替换"
      :duration="900"
      data-testid="thinking-slots"
    >
      <template #title="{ title, status }">
        <span class="thinking-slots-example__title" data-testid="thinking-slots-title"
          >{{ title }} · {{ status }}</span
        >
      </template>
      <template #status="{ status }">
        <span class="thinking-slots-example__status" data-testid="thinking-slots-status"
          >自定义状态：{{ status }}</span
        >
      </template>
      <template #default="{ steps: slotSteps, status }">
        <p class="thinking-slots-example__summary" data-testid="thinking-slots-summary">
          自定义摘要（{{ status }}）：{{ slotSteps.length }} 个步骤
        </p>
        <ul class="thinking-slots-example__list">
          <li v-for="step in slotSteps" :key="step.id">{{ step.label }}</li>
        </ul>
      </template>
    </FitAiThinking>
  </div>
</template>

<style>
.thinking-slots-example {
  display: grid;
  grid-template-columns: minmax(0, 560px);
  gap: var(--fit-space-12);
  align-items: start;
}
.thinking-slots-example__title {
  color: var(--fit-color-primary);
  font-weight: var(--fit-font-weight-semibold);
}
.thinking-slots-example__status {
  color: var(--fit-color-primary);
}
.thinking-slots-example__summary {
  margin: 0;
  color: var(--fit-color-text-primary);
}
.thinking-slots-example__list {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-4);
  margin: 0;
  padding-left: var(--fit-space-20);
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}
</style>
