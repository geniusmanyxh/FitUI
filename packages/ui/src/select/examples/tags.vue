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
const collapsed = ref<(string | number)[]>(['bj', 'sh', 'gz', 'sz', 'hz'])
const all = ref<(string | number)[]>(['bj', 'sh', 'gz', 'sz', 'hz'])
</script>

<template>
  <div class="select-tags-example" data-testid="select-tags-example">
    <FitSelect
      v-model="collapsed"
      :options="cities"
      multiple
      :max-tag-count="3"
      label="最多显示 3 个标签"
      data-testid="select-tags-collapsed"
    />
    <span class="select-tags-example__state" data-testid="select-tags-collapsed-state"
      >collapsed={{ collapsed.join(',') }}</span
    >
    <FitSelect
      v-model="all"
      :options="cities"
      multiple
      label="不限制标签数量"
      data-testid="select-tags-all"
    />
    <span class="select-tags-example__state" data-testid="select-tags-all-state"
      >all={{ all.join(',') }}</span
    >
  </div>
</template>

<style>
.select-tags-example {
  display: grid;
  grid-template-columns: minmax(0, 360px);
  gap: var(--fit-space-12);
  align-items: center;
}
.select-tags-example__state {
  color: var(--fit-color-text-secondary);
  font-family: var(--fit-font-family);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}
</style>
