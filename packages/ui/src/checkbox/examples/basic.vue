<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitCheckbox } from '../index'

const single = ref(false)
const custom = ref('no')
</script>

<template>
  <div class="cb-example">
    <FitCheckbox v-model="single" label="基础复选框" data-testid="cb-basic" />
    <FitCheckbox :model-value="true" disabled label="禁用选中" data-testid="cb-disabled" />
    <FitCheckbox :model-value="false" readonly label="只读" data-testid="cb-readonly" />
    <FitCheckbox v-model="single" border label="边框样式" data-testid="cb-border" />
    <FitCheckbox
      v-model="custom"
      true-value="yes"
      false-value="no"
      label="自定义值"
      data-testid="cb-custom"
    />
    <span data-testid="cb-basic-state">{{ single ? '已勾选' : '未勾选' }}</span>
    <span data-testid="cb-custom-state">{{ custom }}</span>
  </div>
</template>

<style>
.cb-example {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fit-space-16);
  align-items: center;
}
</style>
