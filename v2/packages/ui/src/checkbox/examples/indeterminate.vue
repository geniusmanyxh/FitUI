<script setup lang="ts" vapor>
import { computed, ref } from 'vue'
import { FitCheckbox, FitCheckboxGroup } from '../index'

const options = ['北京', '上海', '广州']
const cities = ref<string[]>([])
const checkAll = computed(() => cities.value.length === options.length)
const indeterminate = computed(() => cities.value.length > 0 && !checkAll.value)

function onCheckAll() {
  cities.value = checkAll.value ? [] : [...options]
}
</script>

<template>
  <div class="cb-indeterminate-example">
    <FitCheckbox
      :model-value="checkAll"
      :indeterminate="indeterminate"
      label="全选"
      data-testid="cb-check-all"
      @change="onCheckAll"
    />
    <FitCheckboxGroup v-model="cities" data-testid="cb-city-group">
      <FitCheckbox v-for="city in options" :key="city" :value="city" :label="city" />
    </FitCheckboxGroup>
    <span data-testid="cb-indeterminate-state">{{ cities.join(',') || '空' }}</span>
  </div>
</template>

<style>
.cb-indeterminate-example {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-12);
  align-items: flex-start;
}
</style>
