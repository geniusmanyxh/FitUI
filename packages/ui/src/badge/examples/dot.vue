<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitBadge } from '../index'

const hidden = ref(false)
</script>

<template>
  <div class="badge-dot-example">
    <FitBadge is-dot>
      <span class="badge-dot-example__block">小红点</span>
    </FitBadge>
    <FitBadge is-dot color="success">
      <span class="badge-dot-example__block">在线</span>
    </FitBadge>
    <FitBadge :value="5" :hidden="hidden">
      <span class="badge-dot-example__block">可隐藏</span>
    </FitBadge>
    <button type="button" class="badge-dot-example__toggle" @click="hidden = !hidden">
      {{ hidden ? '显示徽标' : '隐藏徽标' }}
    </button>
  </div>
</template>

<style>
.badge-dot-example {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fit-space-24);
  align-items: center;
}
.badge-dot-example__block {
  display: inline-block;
  padding: var(--fit-space-8) var(--fit-space-16);
  border-radius: var(--fit-radius-md);
  background: color-mix(in srgb, var(--fit-color-text-primary) 8%, transparent);
}
.badge-dot-example__toggle {
  padding: var(--fit-space-4) var(--fit-space-12);
  border: var(--fit-border-width) solid var(--fit-color-border-control);
  border-radius: var(--fit-radius-sm);
  background: var(--fit-color-bg-surface);
  color: var(--fit-color-text-primary);
  cursor: pointer;
}
</style>
