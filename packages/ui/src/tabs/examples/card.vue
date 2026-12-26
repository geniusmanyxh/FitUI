<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitTabs } from '../index'
import type { FitTabItem } from '../types'

const tabs: FitTabItem[] = [
  { name: 'overview', label: '概览' },
  { name: 'detail', label: '明细' },
  { name: 'log', label: '日志' },
]
const active = ref<string | number>('overview')
const stretchActive = ref<string | number>('day')
const stretchTabs: FitTabItem[] = [
  { name: 'day', label: '日' },
  { name: 'week', label: '周' },
  { name: 'month', label: '月' },
]
</script>

<template>
  <div class="tabs-card-example">
    <FitTabs v-model="active" :tabs="tabs" type="card" data-testid="tabs-card">
      <template #overview>概览内容</template>
      <template #detail>明细内容</template>
      <template #log>日志内容</template>
    </FitTabs>
    <FitTabs
      v-model="stretchActive"
      :tabs="stretchTabs"
      type="card"
      stretch
      data-testid="tabs-card-stretch"
    >
      <template #day>日视图</template>
      <template #week>周视图</template>
      <template #month>月视图</template>
    </FitTabs>
  </div>
</template>

<style>
.tabs-card-example {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-16);
}
</style>
