<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitConfigProvider } from '../../config-provider'
import { FitDateRangePicker, type FitDateRangePreset, type FitDateRangeValue } from '../index'

function localDate(offsetDays: number): string {
  const date = new Date()
  date.setDate(date.getDate() + offsetDays)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function currentMonthRange(): [string, string] {
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth()
  const lastDay = new Date(year, month + 1, 0).getDate()
  const mm = String(month + 1).padStart(2, '0')
  return [`${year}-${mm}-01`, `${year}-${mm}-${String(lastDay).padStart(2, '0')}`]
}

const presets: FitDateRangePreset[] = [
  { label: '最近 7 天', value: [localDate(-6), localDate(0)] },
  { label: '最近 30 天', value: [localDate(-29), localDate(0)] },
  { label: '本月', value: currentMonthRange() },
]
const disabledDate = (date: string) => date === '2026-12-25' || date === '2026-12-26'

const bounded = ref<FitDateRangeValue>(['2026-12-08', '2026-12-18'])
const presetValue = ref<FitDateRangeValue>(null)
const clearable = ref<FitDateRangeValue>(['2026-12-08', '2026-12-18'])
const controlled = ref<FitDateRangeValue>(['2026-12-08', '2026-12-18'])
const open = ref(false)
</script>

<template>
  <FitConfigProvider>
    <div class="date-range-picker-features" data-testid="date-range-picker-features">
      <FitDateRangePicker
        v-model="bounded"
        label="禁用日期与边界"
        :disabled-date="disabledDate"
        min="2026-12-01"
        max="2026-12-31"
        data-testid="date-range-picker-disabled"
      />
      <span
        class="date-range-picker-features__state"
        data-testid="date-range-picker-disabled-state"
      >
        {{ bounded ? `${bounded[0]} ~ ${bounded[1]}` : '空' }}
      </span>
      <FitDateRangePicker
        v-model="presetValue"
        label="快捷范围"
        :presets="presets"
        clearable
        data-testid="date-range-picker-presets"
      />
      <span class="date-range-picker-features__state" data-testid="date-range-picker-presets-state">
        {{ presetValue ? `${presetValue[0]} ~ ${presetValue[1]}` : '空' }}
      </span>
      <FitDateRangePicker
        v-model="clearable"
        label="可清空"
        clearable
        data-testid="date-range-picker-clearable"
      />
      <span
        class="date-range-picker-features__state"
        data-testid="date-range-picker-clearable-state"
      >
        {{ clearable ? `${clearable[0]} ~ ${clearable[1]}` : '空' }}
      </span>
      <FitDateRangePicker
        v-model="controlled"
        v-model:open="open"
        label="受控展开"
        data-testid="date-range-picker-controlled"
      />
      <span class="date-range-picker-features__state" data-testid="date-range-picker-open-state">
        {{ open ? '开' : '关' }}
      </span>
    </div>
  </FitConfigProvider>
</template>

<style>
.date-range-picker-features {
  display: grid;
  grid-template-columns: minmax(0, 300px) auto;
  gap: var(--fit-space-12);
  align-items: center;
  color: var(--fit-color-text-primary);
  font-family: var(--fit-font-family);
  font-size: var(--fit-text-body-size);
}
.date-range-picker-features__state {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
}
</style>
