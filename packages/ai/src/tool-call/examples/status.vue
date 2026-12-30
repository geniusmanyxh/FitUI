<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitAiToolCall } from '../index'

const retries = ref(0)
const log = ref('')
const args = '{\n  "query": "Vapor"\n}'
const result = '{\n  "total": 1,\n  "items": ["FitAiToolCall"]\n}'

function onRetry() {
  retries.value += 1
  log.value = `retry:${retries.value}`
}
</script>

<template>
  <div class="tool-call-status-example">
    <FitAiToolCall name="search_docs" status="pending" data-testid="tool-call-pending" />
    <FitAiToolCall
      name="search_docs"
      status="running"
      :arguments="args"
      data-testid="tool-call-running"
    />
    <FitAiToolCall
      name="read_file"
      title="读取配置文件"
      status="success"
      :arguments="args"
      :result="result"
      data-testid="tool-call-success"
    />
    <FitAiToolCall
      name="run_shell"
      status="error"
      :arguments="args"
      error="命令退出码 1：权限不足"
      data-testid="tool-call-error"
      @retry="onRetry"
    />
    <span class="tool-call-status-example__state" data-testid="tool-call-status-state">{{
      log
    }}</span>
  </div>
</template>

<style>
.tool-call-status-example {
  display: grid;
  grid-template-columns: minmax(0, 560px);
  gap: var(--fit-space-12);
  align-items: start;
}
.tool-call-status-example__state {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}
</style>
