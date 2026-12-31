<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitAiToolCall } from '../index'

const open = ref(true)
const log = ref('')
const args = JSON.stringify({ query: 'FitUI Vapor 组件', limit: 3 }, null, 2)
const result = JSON.stringify({ total: 2, items: ['FitAiThinking', 'FitAiToolCall'] }, null, 2)

function onToggle(value: boolean) {
  log.value = `toggle:${String(value)}`
}
</script>

<template>
  <div class="tool-call-basic-example">
    <FitAiToolCall
      v-model:open="open"
      name="search_docs"
      title="搜索文档"
      status="success"
      :arguments="args"
      :result="result"
      data-testid="tool-call-basic"
      @toggle="onToggle"
    />
    <span class="tool-call-basic-example__state" data-testid="tool-call-basic-state">{{
      log
    }}</span>
    <FitAiToolCall name="get_weather" data-testid="tool-call-minimal" />
  </div>
</template>

<style>
.tool-call-basic-example {
  display: grid;
  grid-template-columns: minmax(0, 560px);
  gap: var(--fit-space-12);
  align-items: start;
}
.tool-call-basic-example__state {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}
</style>
