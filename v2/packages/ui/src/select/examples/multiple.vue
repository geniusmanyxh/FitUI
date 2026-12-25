<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitSelect, type FitSelectOption } from '../index'

const cities: FitSelectOption[] = [
  { value: 'bj', label: '北京' },
  { value: 'sh', label: '上海' },
  { value: 'gz', label: '广州' },
  { value: 'sz', label: '深圳' },
]
const value = ref<(string | number)[]>(['bj'])
const limited = ref<(string | number)[]>([])
</script>

<template>
  <div class="select-multiple-example">
    <FitSelect
      v-model="value"
      :options="cities"
      multiple
      clearable
      label="多选"
      data-testid="select-multiple"
    />
    <span data-testid="select-multiple-state">{{ value.join(',') }}</span>
    <FitSelect
      v-model="limited"
      :options="cities"
      multiple
      :multiple-limit="2"
      label="最多选 2 项"
      data-testid="select-limit"
    />
  </div>
</template>

<style>
.select-multiple-example {
  display: grid;
  grid-template-columns: minmax(0, 320px);
  gap: var(--fit-space-12);
  align-items: center;
}
</style>
