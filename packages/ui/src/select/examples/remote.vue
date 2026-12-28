<script setup lang="ts" vapor>
import { onUnmounted, ref } from 'vue'
import { FitSelect, type FitSelectOption } from '../index'

const initialOptions: FitSelectOption[] = [
  { value: 'c1', label: '客户 1' },
  { value: 'c2', label: '客户 2' },
  { value: 'c3', label: '客户 3' },
  { value: 'c4', label: '客户 4' },
  { value: 'c5', label: '客户 5' },
]
const remotePool: FitSelectOption[] = [
  { value: 'r1', label: '张三' },
  { value: 'r2', label: '张伟' },
  { value: 'r3', label: '李四' },
  { value: 'r4', label: '李娜' },
  { value: 'r5', label: '王五' },
  { value: 'r6', label: '赵六' },
  { value: 'r7', label: '杭州客户' },
  { value: 'r8', label: '上海客户' },
]
const value = ref<string | number>('c1')
const options = ref<FitSelectOption[]>(initialOptions)
const loading = ref(false)
const error = ref(false)
const lastQuery = ref('')
const requestCount = ref(0)

let debounceTimer: ReturnType<typeof setTimeout> | undefined
let requestTimer: ReturnType<typeof setTimeout> | undefined
let requestId = 0

function clearTimers(): void {
  if (debounceTimer !== undefined) {
    clearTimeout(debounceTimer)
    debounceTimer = undefined
  }
  if (requestTimer !== undefined) {
    clearTimeout(requestTimer)
    requestTimer = undefined
  }
}

function runRequest(query: string, recover = false): void {
  const id = ++requestId
  loading.value = true
  error.value = false
  requestTimer = setTimeout(() => {
    requestTimer = undefined
    if (id !== requestId) return
    requestCount.value += 1
    if (query === 'error' && !recover) {
      options.value = []
      error.value = true
      loading.value = false
      return
    }
    options.value =
      query === 'error' || query.trim() === ''
        ? remotePool
        : remotePool.filter((item) => item.label.includes(query))
    loading.value = false
  }, 150)
}

function onSearch(query: string): void {
  lastQuery.value = query
  clearTimers()
  requestId += 1
  if (query.trim() === '') {
    options.value = initialOptions
    loading.value = false
    error.value = false
    return
  }
  loading.value = true
  error.value = false
  debounceTimer = setTimeout(() => {
    debounceTimer = undefined
    runRequest(query)
  }, 250)
}

function onRetry(): void {
  clearTimers()
  runRequest(lastQuery.value, true)
}

onUnmounted(() => {
  clearTimers()
  requestId += 1
})
</script>

<template>
  <div class="select-remote-example" data-testid="select-remote-example">
    <FitSelect
      v-model="value"
      :options="options"
      remote
      clearable
      :loading="loading"
      :error="error"
      label="远程搜索客户"
      placeholder="输入姓名搜索（输入 error 模拟失败）"
      data-testid="select-remote"
      @search="onSearch"
      @retry="onRetry"
    />
    <span class="select-remote-example__state" data-testid="select-remote-state"
      >value={{ value }}|query={{ lastQuery }}|requests={{ requestCount }}</span
    >
  </div>
</template>

<style>
.select-remote-example {
  display: grid;
  grid-template-columns: minmax(0, 360px);
  gap: var(--fit-space-12);
  align-items: center;
}
.select-remote-example__state {
  color: var(--fit-color-text-secondary);
  font-family: var(--fit-font-family);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}
</style>
