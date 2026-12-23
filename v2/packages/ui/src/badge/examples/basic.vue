<script setup lang="ts" vapor>
import { FitBadge } from '../index'
</script>

<template>
  <div class="badge-example">
    <FitBadge :value="12">
      <span class="badge-example__block">消息</span>
    </FitBadge>
    <FitBadge :value="3" color="primary">
      <span class="badge-example__block">通知</span>
    </FitBadge>
    <FitBadge value="new" color="success">
      <span class="badge-example__block">上新</span>
    </FitBadge>
    <FitBadge :value="8" />
  </div>
</template>

<style>
.badge-example {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fit-space-24);
  align-items: center;
}
.badge-example__block {
  display: inline-block;
  padding: var(--fit-space-8) var(--fit-space-16);
  border-radius: var(--fit-radius-md);
  background: color-mix(in srgb, var(--fit-color-text-primary) 8%, transparent);
}
</style>
