<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitButton } from '../../button'
import { FitSkeleton } from '../index'

const loading = ref(true)
</script>

<template>
  <div class="skeleton-toggle-example">
    <FitButton size="sm" color="primary" variant="soft" @click="loading = !loading">
      {{ loading ? '加载完成' : '重新加载' }}
    </FitButton>
    <FitSkeleton :loading="loading" :rows="3">
      <p class="skeleton-toggle-example__content">
        实际内容：loading 切换后骨架平滑让位，容器 aria-live 通知屏幕阅读器。
      </p>
    </FitSkeleton>
  </div>
</template>

<style>
.skeleton-toggle-example {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-16);
  max-width: 420px;
}
.skeleton-toggle-example__content {
  margin: 0;
}
</style>
