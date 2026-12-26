<script setup lang="ts" vapor>
import { FitProgress } from '../index'
</script>

<template>
  <div class="progress-circle-example">
    <FitProgress type="circle" :percentage="70" />
    <FitProgress type="circle" :percentage="100" status="success" :width="100" />
    <FitProgress type="dashboard" :percentage="60" status="warning" />
    <FitProgress type="dashboard" :percentage="30" status="exception" :format="(p) => `${p} 分`" />
  </div>
</template>

<style>
.progress-circle-example {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fit-space-24);
  align-items: center;
}
</style>
