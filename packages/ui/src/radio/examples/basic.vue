<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitRadio } from '../index'

const plan = ref('free')
</script>

<template>
  <div class="radio-example">
    <FitRadio
      v-model="plan"
      value="free"
      name="plan-basic"
      label="免费版"
      data-testid="radio-free"
    />
    <FitRadio v-model="plan" value="pro" name="plan-basic" label="专业版" data-testid="radio-pro" />
    <FitRadio
      :model-value="'x'"
      value="x"
      name="plan-disabled"
      disabled
      label="禁用"
      data-testid="radio-disabled"
    />
    <FitRadio
      v-model="plan"
      value="ent"
      name="plan-basic"
      readonly
      label="只读"
      data-testid="radio-readonly"
    />
    <span data-testid="radio-basic-state">{{ plan }}</span>
  </div>
</template>

<style>
.radio-example {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fit-space-16);
  align-items: center;
}
</style>
