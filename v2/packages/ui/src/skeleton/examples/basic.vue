<script setup lang="ts" vapor>
import { FitSkeleton } from '../index'

// 主演示实例绑定 props，供 DemoPanel 实时调试覆盖
const {
  rows = 3,
  type = 'text',
  animated = true,
} = defineProps<{
  rows?: number
  type?: 'text' | 'image' | 'custom'
  animated?: boolean
}>()
</script>

<template>
  <div class="skeleton-example">
    <FitSkeleton :rows="rows" :type="type" :animated="animated" />
  </div>
</template>

<style>
.skeleton-example {
  max-width: 420px;
}
</style>
