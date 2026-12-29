<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitConfigProvider } from '../../config-provider'
import { FitTimePicker, type FitTimeValue } from '../index'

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

const time = ref<FitTimeValue>('09:30:00')
const empty = ref<FitTimeValue>(null)
</script>

<template>
  <FitConfigProvider>
    <div class="time-picker-example" data-testid="time-picker-basic-example">
      <FitTimePicker
        v-model="time"
        label="基础时间"
        :size="size"
        :disabled="disabled"
        :readonly="readonly"
        :clearable="clearable"
        :status="status || undefined"
        data-testid="time-picker-basic"
      />
      <span class="time-picker-example__state" data-testid="time-picker-basic-state">
        {{ time ?? '空' }}
      </span>
      <FitTimePicker
        v-model="empty"
        label="空值时间"
        placeholder="请选择时间"
        data-testid="time-picker-empty"
      />
      <span class="time-picker-example__state" data-testid="time-picker-empty-state">
        {{ empty ?? '空' }}
      </span>
    </div>
  </FitConfigProvider>
</template>

<style>
.time-picker-example {
  display: grid;
  grid-template-columns: minmax(0, 260px) auto;
  gap: var(--fit-space-12);
  align-items: center;
  color: var(--fit-color-text-primary);
  font-family: var(--fit-font-family);
  font-size: var(--fit-text-body-size);
}
.time-picker-example__state {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
}
</style>
