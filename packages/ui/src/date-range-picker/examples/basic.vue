<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitConfigProvider } from '../../config-provider'
import { FitDateRangePicker, type FitDateRangeValue } from '../index'

// 主演示实例绑定 props，供 DemoPanel 实时调试覆盖
const {
  size = 'md',
  disabled = false,
  readonly = false,
  clearable = false,
  status = '',
} = defineProps<{
  size?: 'sm' | 'md' | 'lg'
  disabled?: boolean
  readonly?: boolean
  clearable?: boolean
  status?: 'error' | 'success' | 'warning' | ''
}>()

const range = ref<FitDateRangeValue>(['2026-12-08', '2026-12-18'])
const empty = ref<FitDateRangeValue>(null)
</script>

<template>
  <FitConfigProvider>
    <div class="date-range-picker-example" data-testid="date-range-picker-basic-example">
      <FitDateRangePicker
        v-model="range"
        label="基础日期范围"
        :size="size"
        :disabled="disabled"
        :readonly="readonly"
        :clearable="clearable"
        :status="status || undefined"
        data-testid="date-range-picker-basic"
      />
      <span class="date-range-picker-example__state" data-testid="date-range-picker-basic-state">
        {{ range ? `${range[0]} ~ ${range[1]}` : '空' }}
      </span>
      <FitDateRangePicker
        v-model="empty"
        label="空值日期范围"
        placeholder="请选择日期范围"
        data-testid="date-range-picker-empty"
      />
      <span class="date-range-picker-example__state" data-testid="date-range-picker-empty-state">
        {{ empty ? `${empty[0]} ~ ${empty[1]}` : '空' }}
      </span>
    </div>
  </FitConfigProvider>
</template>

<style>
.date-range-picker-example {
  display: grid;
  grid-template-columns: minmax(0, 300px) auto;
  gap: var(--fit-space-12);
  align-items: center;
  color: var(--fit-color-text-primary);
  font-family: var(--fit-font-family);
  font-size: var(--fit-text-body-size);
}
.date-range-picker-example__state {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
}
</style>
