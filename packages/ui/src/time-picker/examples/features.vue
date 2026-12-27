<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitConfigProvider } from '../../config-provider'
import { FitTimePicker, type FitTimeValue } from '../index'

const disabledTime = (time: string) => time >= '12:00:00' && time < '13:00:00'

const bounded = ref<FitTimeValue>('10:30:00')
const stepped = ref<FitTimeValue>('10:30:00')
const clearable = ref<FitTimeValue>('14:15:00')
const controlled = ref<FitTimeValue>('08:00:00')
const open = ref(false)
</script>

<template>
  <FitConfigProvider>
    <div class="time-picker-features" data-testid="time-picker-features">
      <FitTimePicker
        v-model="bounded"
        label="时间限制"
        min="09:00:00"
        max="18:00:00"
        :disabled-time="disabledTime"
        data-testid="time-picker-bounded"
      />
      <span class="time-picker-features__state" data-testid="time-picker-bounded-state">
        {{ bounded ?? '空' }}
      </span>
      <FitTimePicker
        v-model="stepped"
        label="5 分钟步长"
        :step="300"
        data-testid="time-picker-stepped"
      />
      <span class="time-picker-features__state" data-testid="time-picker-stepped-state">
        {{ stepped ?? '空' }}
      </span>
      <FitTimePicker
        v-model="clearable"
        label="可清空"
        clearable
        data-testid="time-picker-clearable"
      />
      <span class="time-picker-features__state" data-testid="time-picker-clearable-state">
        {{ clearable ?? '空' }}
      </span>
      <FitTimePicker
        v-model="controlled"
        v-model:open="open"
        label="受控展开"
        data-testid="time-picker-controlled"
      />
      <span class="time-picker-features__state" data-testid="time-picker-open-state">
        {{ open ? '开' : '关' }}
      </span>
    </div>
  </FitConfigProvider>
</template>

<style>
.time-picker-features {
  display: grid;
  grid-template-columns: minmax(0, 280px) auto;
  gap: var(--fit-space-12);
  align-items: center;
  color: var(--fit-color-text-primary);
  font-family: var(--fit-font-family);
  font-size: var(--fit-text-body-size);
}
.time-picker-features__state {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
}
</style>
