<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitAiToolCall } from '../index'

const open = ref(true)
const log = ref('')

function onRetry() {
  log.value = 'retry'
}
</script>

<template>
  <div class="tool-call-slots-example">
    <FitAiToolCall
      v-model:open="open"
      name="custom_tool"
      title="插槽自定义"
      status="error"
      arguments="参数原文"
      result="结果原文"
      error="默认错误原文"
      data-testid="tool-call-slots"
      @retry="onRetry"
    >
      <template #icon="{ status }">
        <span class="tool-call-slots-example__icon" data-testid="tool-call-slots-icon"
          >★{{ status }}</span
        >
      </template>
      <template #arguments="{ arguments: slotArgs, toolName }">
        <p class="tool-call-slots-example__args" data-testid="tool-call-slots-args">
          {{ toolName }}:{{ slotArgs }}
        </p>
      </template>
      <template #result="{ result: slotResult, status }">
        <p class="tool-call-slots-example__result" data-testid="tool-call-slots-result">
          {{ status }}:{{ slotResult }}
        </p>
      </template>
      <template #actions="{ status, retry }">
        <button
          type="button"
          class="tool-call-slots-example__action"
          data-testid="tool-call-slots-action"
          @click="retry()"
        >
          自定义操作：{{ status }}
        </button>
      </template>
    </FitAiToolCall>
    <span class="tool-call-slots-example__state" data-testid="tool-call-slots-state">{{
      log
    }}</span>
  </div>
</template>

<style>
.tool-call-slots-example {
  display: grid;
  grid-template-columns: minmax(0, 560px);
  gap: var(--fit-space-12);
  align-items: start;
}
.tool-call-slots-example__icon {
  color: var(--fit-color-primary);
}
.tool-call-slots-example__args,
.tool-call-slots-example__result {
  margin: 0;
  color: var(--fit-color-text-primary);
  font-family: var(--fit-font-family-code);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}
.tool-call-slots-example__action {
  box-sizing: border-box;
  min-height: var(--fit-control-height-sm);
  padding: 0 var(--fit-space-8);
  border: var(--fit-border-width) solid var(--fit-color-border-control);
  border-radius: var(--fit-radius-sm);
  background: var(--fit-color-bg-surface);
  color: var(--fit-color-text-primary);
  font-family: var(--fit-font-family);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
  cursor: pointer;
}
.tool-call-slots-example__action:focus-visible {
  outline: var(--fit-focus-ring-width) solid var(--fit-color-primary);
  outline-offset: var(--fit-focus-ring-offset);
}
.tool-call-slots-example__state {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}
</style>
