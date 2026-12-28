<script setup lang="ts" vapor>
import { ref } from 'vue'
import FitSelect from '../select.vue'
import type { FitSelectOption } from '../types'

// 测试宿主：验证 #option / #selected / #empty / #error 作用域插槽的编译期契约与响应式更新
const options: FitSelectOption[] = [
  { value: '1', label: '选项1' },
  { value: '2', label: '选项2' },
  { value: '3', label: '选项3' },
]
const value = ref<string | number>('1')
const multipleValue = ref<(string | number)[]>(['1', '2'])
const filterValue = ref<string | number>('1')
const emptyQuery = ref<string | number>('')
const retries = ref(0)
function onRetry(): void {
  retries.value += 1
}
</script>

<template>
  <FitSelect v-model="value" :options="options" label="自定义选项" data-testid="host-option">
    <template #option="{ option, selected, active }">
      <span class="custom-option"
        >{{ option.label }}|{{ selected ? 'sel' : 'unsel' }}|{{ active ? 'active' : 'idle' }}</span
      >
    </template>
    <template #selected="{ option, value: selectedValue, label }">
      <span class="custom-selected">已选:{{ label }}:{{ selectedValue }}:{{ option.label }}</span>
    </template>
  </FitSelect>
  <FitSelect
    v-model="multipleValue"
    :options="options"
    multiple
    label="自定义多选"
    data-testid="host-multiple"
  >
    <template #selected="{ label }">
      <span class="custom-tag">标签:{{ label }}</span>
    </template>
  </FitSelect>
  <FitSelect
    v-model="filterValue"
    :options="options"
    filterable
    label="自定义搜索已选"
    data-testid="host-filter-selected"
  >
    <template #selected="{ label }">
      <span class="custom-filter-selected">自定义:{{ label }}</span>
    </template>
  </FitSelect>
  <FitSelect
    v-model="emptyQuery"
    :options="[]"
    filterable
    label="自定义空态"
    data-testid="host-empty"
  >
    <template #empty="{ query }">
      <span class="custom-empty">无结果:{{ query }}</span>
    </template>
  </FitSelect>
  <FitSelect :options="[]" error label="自定义错误" data-testid="host-error" @retry="onRetry">
    <template #error="{ errorText, retry }">
      <button type="button" class="custom-retry" @click="retry">重试:{{ errorText }}</button>
    </template>
  </FitSelect>
  <span class="retries-state">{{ retries }}</span>
</template>
