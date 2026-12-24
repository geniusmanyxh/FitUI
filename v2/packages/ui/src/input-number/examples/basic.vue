<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitInputNumber } from '../index'

const value = ref<number | null>(1)
const empty = ref<number | null>(null)
const right = ref<number | null>(5)
const strict = ref<number | null>(3)
</script>

<template>
  <div class="in-example">
    <FitInputNumber v-model="value" :min="0" :max="10" label="基础计数" data-testid="in-basic" />
    <span data-testid="in-basic-state">{{ value ?? '空' }}</span>
    <FitInputNumber v-model="empty" :min="0" :max="10" label="空值" data-testid="in-empty" />
    <span data-testid="in-empty-state">{{ empty ?? '空' }}</span>
    <FitInputNumber
      v-model="right"
      controls-position="right"
      label="右侧按钮"
      data-testid="in-right"
    />
    <FitInputNumber
      :model-value="2"
      :controls="false"
      label="无按钮"
      data-testid="in-no-controls"
    />
    <FitInputNumber
      v-model="strict"
      :step="3"
      step-strictly
      :min="0"
      :max="12"
      label="严格步进"
      data-testid="in-strict"
    />
    <FitInputNumber
      :model-value="1.25"
      :step="0.1"
      :precision="2"
      label="精度"
      data-testid="in-precision"
    />
    <FitInputNumber :model-value="3" size="sm" label="小尺寸" data-testid="in-sm" />
    <FitInputNumber :model-value="3" size="lg" label="大尺寸" data-testid="in-lg" />
    <FitInputNumber :model-value="3" disabled label="禁用" data-testid="in-disabled" />
    <FitInputNumber :model-value="3" readonly label="只读" data-testid="in-readonly" />
  </div>
</template>

<style>
.in-example {
  display: grid;
  grid-template-columns: max-content;
  gap: var(--fit-space-12);
  align-items: center;
}
</style>
