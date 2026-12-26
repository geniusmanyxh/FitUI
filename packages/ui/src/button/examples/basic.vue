<script setup lang="ts" vapor>
import { FitButton } from '../index'
</script>

<template>
  <div class="btn-example">
    <FitButton>默认按钮</FitButton>
    <FitButton color="primary" variant="solid">主要按钮</FitButton>
    <FitButton color="danger" variant="soft">危险操作</FitButton>
    <FitButton disabled>禁用</FitButton>
  </div>
</template>

<style>
.btn-example {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fit-space-12);
  align-items: center;
}
</style>
