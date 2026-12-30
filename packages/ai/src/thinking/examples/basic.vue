<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitAiThinking } from '../index'

const open = ref(true)
const log = ref('')

function onToggle(value: boolean) {
  log.value = `toggle:${String(value)}`
}
</script>

<template>
  <div class="thinking-basic-example">
    <FitAiThinking
      v-model:open="open"
      content="先确认需求边界，再梳理组件契约与示例结构，最后核对测试与文档。"
      :duration="1200"
      data-testid="thinking-basic"
      @toggle="onToggle"
    />
    <span class="thinking-basic-example__state" data-testid="thinking-basic-state">{{ log }}</span>
    <FitAiThinking
      status="running"
      content="正在整理公开摘要与步骤…"
      data-testid="thinking-running"
    />
    <FitAiThinking data-testid="thinking-minimal" />
  </div>
</template>

<style>
.thinking-basic-example {
  display: grid;
  grid-template-columns: minmax(0, 560px);
  gap: var(--fit-space-12);
  align-items: start;
}
.thinking-basic-example__state {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}
</style>
