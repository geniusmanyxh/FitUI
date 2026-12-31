<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitAiToolCall } from '../index'

const open = ref(false)
const log = ref('')
const longArgs = JSON.stringify(
  { path: '/workspace/src/app.ts', lines: 400, mode: 'read' },
  null,
  2,
)
const longResult = Array.from({ length: 24 }, (_, index) => `line ${index + 1}: 结果内容`).join(
  '\n',
)

function onToggle(value: boolean) {
  log.value = `toggle:${String(value)}`
}
</script>

<template>
  <div class="tool-call-collapsible-example">
    <div class="tool-call-collapsible-example__controls">
      <button
        type="button"
        class="tool-call-collapsible-example__button"
        data-testid="tool-call-collapsible-external"
        @click="open = !open"
      >
        {{ open ? '收起' : '展开' }}
      </button>
    </div>
    <FitAiToolCall
      v-model:open="open"
      name="read_file"
      title="读取长文件"
      status="success"
      :arguments="longArgs"
      :result="longResult"
      data-testid="tool-call-collapsible"
      @toggle="onToggle"
    />
    <span class="tool-call-collapsible-example__state" data-testid="tool-call-collapsible-state"
      >{{ log }}|{{ String(open) }}</span
    >
  </div>
</template>

<style>
.tool-call-collapsible-example {
  display: grid;
  grid-template-columns: minmax(0, 560px);
  gap: var(--fit-space-12);
  align-items: start;
}
.tool-call-collapsible-example__controls {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fit-space-8);
}
.tool-call-collapsible-example__button {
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
.tool-call-collapsible-example__button:hover {
  border-color: var(--fit-color-primary-hover);
  background: color-mix(in srgb, var(--fit-color-primary) 8%, var(--fit-color-bg-surface));
}
.tool-call-collapsible-example__button:focus-visible {
  outline: var(--fit-focus-ring-width) solid var(--fit-color-primary);
  outline-offset: var(--fit-focus-ring-offset);
}
.tool-call-collapsible-example__state {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}
</style>
