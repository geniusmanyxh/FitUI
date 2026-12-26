<script setup lang="ts" vapor>
import { FitProgress } from '../index'

// 分段色：按百分比取段（示例演示用固定色，业务请优先语义 tokens）
const segments = ['#f56c6c', '#e6a23c', '#67c23a']
</script>

<template>
  <div class="progress-custom-example">
    <FitProgress :percentage="80" :color="segments" />
    <FitProgress :percentage="45" :format="(p) => `已完成 ${p}/100`" />
    <FitProgress :percentage="60" striped striped-flow :stroke-width="14" />
    <FitProgress indeterminate :duration="2000" />
    <FitProgress type="circle" indeterminate :width="80" />
  </div>
</template>

<style>
.progress-custom-example {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-12);
  max-width: 420px;
}
</style>
