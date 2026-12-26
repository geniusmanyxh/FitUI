<script setup lang="ts" vapor>
import { FitIcon } from '../index'
import type { FitIconData } from '../types'

// 示例内联图标对象（真实使用按需导入 @fit-internal/icons 单图标模块）
const checkIcon: FitIconData = {
  viewBox: '0 0 24 24',
  body: '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-11"/></g>',
}
</script>

<template>
  <div class="demo-icon-basic">
    <FitIcon :icon="checkIcon" :size="14" />
    <FitIcon :icon="checkIcon" :size="16" />
    <FitIcon :icon="checkIcon" :size="20" />
    <FitIcon :icon="checkIcon" :size="24" label="完成" class="demo-icon-basic--primary" />
  </div>
</template>

<style scoped>
.demo-icon-basic {
  display: flex;
  align-items: center;
  gap: var(--fit-space-16);
}
.demo-icon-basic--primary {
  color: var(--fit-color-primary);
}
</style>
