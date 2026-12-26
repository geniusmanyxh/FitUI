<script setup lang="ts" vapor>
import { FitButton } from '../index'
</script>

<template>
  <div class="btn-sizes">
    <FitButton color="primary" variant="solid" size="sm">小号 28px</FitButton>
    <FitButton color="primary" variant="solid" size="md">中号 36px</FitButton>
    <FitButton color="primary" variant="solid" size="lg">大号 44px</FitButton>
    <FitButton color="primary" variant="outline" size="sm" dashed>虚线小号</FitButton>
    <FitButton color="primary" variant="solid" block>块级按钮</FitButton>
  </div>
</template>

<style>
.btn-sizes {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fit-space-12);
  align-items: center;
  max-width: 480px;
}
</style>
