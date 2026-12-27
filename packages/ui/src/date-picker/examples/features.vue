<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitConfigProvider } from '../../config-provider'
import { FitDatePicker, type FitDatePreset, type FitDateValue } from '../index'

function localDate(offsetDays: number): string {
  const date = new Date()
  date.setDate(date.getDate() + offsetDays)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const presets: FitDatePreset[] = [
  { label: '今天', value: localDate(0) },
  { label: '昨天', value: localDate(-1) },
  { label: '一周前', value: localDate(-7) },
]
const disabledDate = (date: string) => date === '2026-12-25' || date === '2026-12-26'

const bounded = ref<FitDateValue>('2026-12-15')
const presetValue = ref<FitDateValue>(null)
const clearable = ref<FitDateValue>('2026-12-28')
const controlled = ref<FitDateValue>('2026-12-28')
const open = ref(false)
</script>

<template>
  <FitConfigProvider>
    <div class="date-picker-features" data-testid="date-picker-features">
      <FitDatePicker
        v-model="bounded"
        label="禁用日期与边界"
        :disabled-date="disabledDate"
        min="2026-12-01"
        max="2026-12-31"
        data-testid="date-picker-disabled"
      />
      <span class="date-picker-features__state" data-testid="date-picker-disabled-state">
        {{ bounded ?? '空' }}
      </span>
      <FitDatePicker
        v-model="presetValue"
        label="快捷选择"
        :presets="presets"
        clearable
        data-testid="date-picker-presets"
      />
      <span class="date-picker-features__state" data-testid="date-picker-presets-state">
        {{ presetValue ?? '空' }}
      </span>
      <FitDatePicker
        v-model="clearable"
        label="可清空"
        clearable
        data-testid="date-picker-clearable"
      />
      <span class="date-picker-features__state" data-testid="date-picker-clearable-state">
        {{ clearable ?? '空' }}
      </span>
      <FitDatePicker
        v-model="controlled"
        v-model:open="open"
        label="受控展开"
        data-testid="date-picker-controlled"
      />
      <span class="date-picker-features__state" data-testid="date-picker-open-state">
        {{ open ? '开' : '关' }}
      </span>
    </div>
  </FitConfigProvider>
</template>

<style>
.date-picker-features {
  display: grid;
  grid-template-columns: minmax(0, 280px) auto;
  gap: var(--fit-space-12);
  align-items: center;
  color: var(--fit-color-text-primary);
  font-family: var(--fit-font-family);
  font-size: var(--fit-text-body-size);
}
.date-picker-features__state {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
}
</style>
