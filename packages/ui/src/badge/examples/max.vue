<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitBadge } from '../index'

const count = ref(10)
</script>

<template>
  <div class="badge-max-example">
    <FitBadge :value="count" :max="99">
      <span class="badge-max-example__block">默认上限 99</span>
    </FitBadge>
    <FitBadge :value="count" :max="10" color="warning">
      <span class="badge-max-example__block">上限 10</span>
    </FitBadge>
    <button type="button" class="badge-max-example__add" @click="count += 30">+30</button>
  </div>
</template>

<style>
.badge-max-example {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fit-space-24);
  align-items: center;
}
.badge-max-example__block {
  display: inline-block;
  padding: var(--fit-space-8) var(--fit-space-16);
  border-radius: var(--fit-radius-md);
  background: color-mix(in srgb, var(--fit-color-text-primary) 8%, transparent);
}
.badge-max-example__add {
  padding: var(--fit-space-4) var(--fit-space-12);
  border: var(--fit-border-width) solid var(--fit-color-border-control);
  border-radius: var(--fit-radius-sm);
  background: var(--fit-color-bg-surface);
  color: var(--fit-color-text-primary);
  cursor: pointer;
}
</style>
