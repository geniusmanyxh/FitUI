<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitSelect, type FitSelectOption } from '../index'

const cities: FitSelectOption[] = [
  { value: 'bj', label: '北京' },
  { value: 'sh', label: '上海' },
  { value: 'gz', label: '广州' },
  { value: 'sz', label: '深圳', disabled: true },
]
const value = ref('')
const clearable = ref('sh')
</script>

<template>
  <div class="select-example">
    <FitSelect v-model="value" :options="cities" label="基础单选" data-testid="select-basic" />
    <span data-testid="select-basic-state">{{ value }}</span>
    <FitSelect
      v-model="clearable"
      :options="cities"
      clearable
      label="可清空"
      data-testid="select-clearable"
    />
    <FitSelect
      model-value="sh"
      :options="cities"
      disabled
      label="禁用"
      data-testid="select-disabled"
    />
    <FitSelect
      model-value="sh"
      :options="cities"
      size="sm"
      label="小尺寸"
      data-testid="select-sm"
    />
    <FitSelect
      model-value="sh"
      :options="cities"
      size="md"
      label="中尺寸"
      data-testid="select-md"
    />
    <FitSelect
      model-value="sh"
      :options="cities"
      size="lg"
      label="大尺寸"
      data-testid="select-lg"
    />
    <FitSelect
      model-value="sh"
      :options="cities"
      status="error"
      label="错误状态"
      data-testid="select-error"
    />
  </div>
</template>

<style>
.select-example {
  display: grid;
  grid-template-columns: minmax(0, 260px);
  gap: var(--fit-space-12);
  align-items: center;
}
</style>
