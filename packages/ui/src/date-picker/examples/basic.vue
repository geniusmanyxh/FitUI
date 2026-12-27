<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitConfigProvider } from '../../config-provider'
import { FitDatePicker, type FitDateValue } from '../index'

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

const date = ref<FitDateValue>('2026-12-28')
const empty = ref<FitDateValue>(null)
</script>

<template>
  <FitConfigProvider>
    <div class="date-picker-example" data-testid="date-picker-basic-example">
      <FitDatePicker
        v-model="date"
        label="基础日期"
        :size="size"
        :disabled="disabled"
        :readonly="readonly"
        :clearable="clearable"
        :status="status || undefined"
        data-testid="date-picker-basic"
      />
      <span class="date-picker-example__state" data-testid="date-picker-basic-state">
        {{ date ?? '空' }}
      </span>
      <FitDatePicker
        v-model="empty"
        label="空值日期"
        placeholder="请选择日期"
        data-testid="date-picker-empty"
      />
      <span class="date-picker-example__state" data-testid="date-picker-empty-state">
        {{ empty ?? '空' }}
      </span>
    </div>
  </FitConfigProvider>
</template>

<style>
.date-picker-example {
  display: grid;
  grid-template-columns: minmax(0, 260px) auto;
  gap: var(--fit-space-12);
  align-items: center;
  color: var(--fit-color-text-primary);
  font-family: var(--fit-font-family);
  font-size: var(--fit-text-body-size);
}
.date-picker-example__state {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
}
</style>
