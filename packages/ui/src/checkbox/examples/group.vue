<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitCheckbox, FitCheckboxGroup } from '../index'

const cities = ref(['beijing'])
const limited = ref(['a'])
</script>

<template>
  <div class="cb-group-example">
    <FitCheckboxGroup v-model="cities" data-testid="cb-group">
      <FitCheckbox value="beijing" label="北京" data-testid="cb-city-beijing" />
      <FitCheckbox value="shanghai" label="上海" data-testid="cb-city-shanghai" />
      <FitCheckbox value="guangzhou" label="广州" data-testid="cb-city-guangzhou" />
    </FitCheckboxGroup>
    <span data-testid="cb-group-state">{{ cities.join(',') }}</span>

    <FitCheckboxGroup v-model="limited" :min="1" :max="2" data-testid="cb-group-limited">
      <FitCheckbox value="a" label="A" data-testid="cb-limited-a" />
      <FitCheckbox value="b" label="B" data-testid="cb-limited-b" />
      <FitCheckbox value="c" label="C" data-testid="cb-limited-c" />
    </FitCheckboxGroup>
    <span data-testid="cb-limited-state">{{ limited.join(',') }}</span>

    <FitCheckboxGroup :model-value="['x']" disabled data-testid="cb-group-disabled">
      <FitCheckbox value="x" label="整组禁用 X" />
      <FitCheckbox value="y" label="整组禁用 Y" />
    </FitCheckboxGroup>
  </div>
</template>

<style>
.cb-group-example {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-12);
  align-items: flex-start;
}
</style>
