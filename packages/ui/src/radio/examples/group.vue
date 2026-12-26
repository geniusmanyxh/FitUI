<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitRadio, FitRadioGroup } from '../index'

const size = ref('md')
const fruit = ref('apple')
</script>

<template>
  <div class="radio-group-example">
    <FitRadioGroup v-model="size" data-testid="radio-group">
      <FitRadio value="sm" label="小" data-testid="radio-size-sm" />
      <FitRadio value="md" label="中" data-testid="radio-size-md" />
      <FitRadio value="lg" label="大" data-testid="radio-size-lg" />
      <FitRadio value="xl" label="超大（禁用）" disabled data-testid="radio-size-xl" />
    </FitRadioGroup>
    <span data-testid="radio-group-state">{{ size }}</span>

    <FitRadioGroup v-model="fruit" size="sm" data-testid="radio-group-sm">
      <FitRadio value="apple" label="苹果" />
      <FitRadio value="banana" label="香蕉" />
    </FitRadioGroup>

    <FitRadioGroup :model-value="'a'" disabled data-testid="radio-group-disabled">
      <FitRadio value="a" label="整组禁用 A" />
      <FitRadio value="b" label="整组禁用 B" />
    </FitRadioGroup>
  </div>
</template>

<style>
.radio-group-example {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-12);
  align-items: flex-start;
}
</style>
