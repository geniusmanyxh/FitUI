<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitSelect, type FitSelectOption } from '../index'

const options: FitSelectOption[] = Array.from({ length: 10000 }, (_, index) => ({
  value: index + 1,
  label: `选项 ${index + 1}`,
}))
const single = ref<string | number>('')
const multiple = ref<(string | number)[]>([])
</script>

<template>
  <div class="select-virtual-example" data-testid="select-virtual-example">
    <FitSelect
      v-model="single"
      :options="options"
      virtual
      :option-height="32"
      filterable
      clearable
      label="虚拟滚动单选（10000 项）"
      data-testid="select-virtual"
    />
    <span class="select-virtual-example__state" data-testid="select-virtual-state"
      >single={{ single }}</span
    >
    <FitSelect
      v-model="multiple"
      :options="options"
      virtual
      :option-height="32"
      multiple
      label="虚拟滚动多选（10000 项）"
      data-testid="select-virtual-multiple"
    />
    <span class="select-virtual-example__state" data-testid="select-virtual-multiple-state"
      >multiple={{ multiple.join(',') }}</span
    >
  </div>
</template>

<style>
.select-virtual-example {
  display: grid;
  grid-template-columns: minmax(0, 360px);
  gap: var(--fit-space-12);
  align-items: center;
}
.select-virtual-example__state {
  color: var(--fit-color-text-secondary);
  font-family: var(--fit-font-family);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}
</style>
