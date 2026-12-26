<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitSelect, type FitSelectOption } from '../index'

const cities: FitSelectOption[] = [
  { value: 'bj', label: '北京' },
  { value: 'sh', label: '上海' },
  { value: 'gz', label: '广州' },
  { value: 'sz', label: '深圳' },
  { value: 'hz', label: '杭州' },
]
const grouped: FitSelectOption[] = [
  {
    value: 'north',
    label: '华北',
    children: [
      { value: 'bj', label: '北京' },
      { value: 'tj', label: '天津' },
    ],
  },
  {
    value: 'east',
    label: '华东',
    children: [
      { value: 'sh', label: '上海' },
      { value: 'hz', label: '杭州' },
    ],
  },
]
const value = ref('')
const group = ref('')
</script>

<template>
  <div class="select-filterable-example">
    <FitSelect
      v-model="value"
      :options="cities"
      filterable
      label="可搜索"
      data-testid="select-filterable"
    />
    <span data-testid="select-filterable-state">{{ value }}</span>
    <FitSelect
      v-model="group"
      :options="grouped"
      filterable
      label="分组搜索"
      data-testid="select-group"
    />
  </div>
</template>

<style>
.select-filterable-example {
  display: grid;
  grid-template-columns: minmax(0, 260px);
  gap: var(--fit-space-12);
  align-items: center;
}
</style>
