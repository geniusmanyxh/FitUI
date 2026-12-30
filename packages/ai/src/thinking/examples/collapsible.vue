<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitAiThinking } from '../index'
import type { FitAiThinkingStatus } from '../types'

const open = ref(false)
const status = ref<FitAiThinkingStatus>('done')
const log = ref('')
const statuses: FitAiThinkingStatus[] = ['pending', 'running', 'done', 'error']

function onToggle(value: boolean) {
  log.value = `toggle:${String(value)}`
}

function setStatus(next: FitAiThinkingStatus) {
  status.value = next
}
</script>

<template>
  <div class="thinking-collapsible-example">
    <div class="thinking-collapsible-example__controls">
      <button
        type="button"
        class="thinking-collapsible-example__button"
        data-testid="thinking-collapsible-external"
        @click="open = !open"
      >
        {{ open ? '收起' : '展开' }}
      </button>
      <button
        v-for="item in statuses"
        :key="item"
        type="button"
        class="thinking-collapsible-example__button"
        :data-testid="`thinking-collapsible-status-${item}`"
        @click="setStatus(item)"
      >
        {{ item }}
      </button>
    </div>
    <FitAiThinking
      v-model:open="open"
      :status="status"
      title="受控折叠与状态切换"
      content="通过 v-model:open 控制展开状态，status 驱动指示器与状态播报。"
      :duration="1500"
      data-testid="thinking-collapsible"
      @toggle="onToggle"
    />
    <span class="thinking-collapsible-example__state" data-testid="thinking-collapsible-state"
      >{{ log }}|{{ String(open) }}</span
    >
  </div>
</template>

<style>
.thinking-collapsible-example {
  display: grid;
  grid-template-columns: minmax(0, 560px);
  gap: var(--fit-space-12);
  align-items: start;
}
.thinking-collapsible-example__controls {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fit-space-8);
}
.thinking-collapsible-example__button {
  box-sizing: border-box;
  min-height: var(--fit-control-height-sm);
  padding: 0 var(--fit-space-12);
  border: var(--fit-border-width) solid var(--fit-color-border-control);
  border-radius: var(--fit-radius-md);
  background: var(--fit-color-bg-surface);
  color: var(--fit-color-text-primary);
  font-family: var(--fit-font-family);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
  cursor: pointer;
}
.thinking-collapsible-example__button:hover {
  border-color: var(--fit-color-primary-hover);
  background: color-mix(in srgb, var(--fit-color-primary) 8%, var(--fit-color-bg-surface));
}
.thinking-collapsible-example__button:focus-visible {
  outline: var(--fit-focus-ring-width) solid var(--fit-color-primary);
  outline-offset: var(--fit-focus-ring-offset);
}
.thinking-collapsible-example__state {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}
</style>
