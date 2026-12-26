<script setup lang="ts" vapor>
import { FitButton, FitButtonGroup } from '../index'
</script>

<template>
  <div class="btn-group-example">
    <FitButtonGroup color="primary" variant="outline">
      <FitButton>左</FitButton>
      <FitButton>中</FitButton>
      <FitButton>右</FitButton>
    </FitButtonGroup>
    <FitButtonGroup color="primary" variant="solid" size="sm">
      <FitButton>日</FitButton>
      <FitButton>周</FitButton>
      <FitButton>月</FitButton>
    </FitButtonGroup>
    <FitButtonGroup variant="outline" disabled>
      <FitButton>整组禁用</FitButton>
      <FitButton>不可点击</FitButton>
    </FitButtonGroup>
  </div>
</template>

<style>
.btn-group-example {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fit-space-12);
  align-items: center;
}
</style>
