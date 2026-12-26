<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitProgress } from '../index'

const percentage = ref(40)
</script>

<template>
  <div class="progress-example">
    <FitProgress :percentage="percentage" />
    <FitProgress :percentage="100" status="success" />
    <FitProgress :percentage="60" status="warning" />
    <FitProgress :percentage="30" status="exception" />
    <FitProgress :percentage="50" text-inside :stroke-width="18" />
    <div class="progress-example__controls">
      <button type="button" @click="percentage = Math.max(0, percentage - 10)">-10</button>
      <button type="button" @click="percentage = Math.min(100, percentage + 10)">+10</button>
    </div>
  </div>
</template>

<style>
.progress-example {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-12);
  max-width: 420px;
}
.progress-example__controls {
  display: flex;
  gap: var(--fit-space-8);
}
.progress-example__controls button {
  padding: var(--fit-space-4) var(--fit-space-12);
  border: var(--fit-border-width) solid var(--fit-color-border-control);
  border-radius: var(--fit-radius-sm);
  background: var(--fit-color-bg-surface);
  color: var(--fit-color-text-primary);
  cursor: pointer;
}
</style>
