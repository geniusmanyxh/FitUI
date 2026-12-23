<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitAvatar } from '../index'
import type { FitIconData } from '../../icon/types'

// 内联图标数据（示例不依赖 icons 包）
const userIcon: FitIconData = {
  viewBox: '0 0 24 24',
  body: '<path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm0 2c-4 0-7 2-7 4.5V20h14v-1.5c0-2.5-3-4.5-7-4.5z" fill="currentColor"/>',
}

const src = ref('https://invalid.example.com/broken.png')
const errors = ref(0)
function retry() {
  src.value = `https://invalid.example.com/broken.png?t=${Date.now()}`
}
</script>

<template>
  <div class="avatar-fallback-example">
    <!-- 加载失败 → icon 回退 -->
    <FitAvatar :src="src" :icon="userIcon" :size="48" @error="errors++" />
    <!-- 加载失败 → text 回退 -->
    <FitAvatar :src="src" text="回退" :size="48" />
    <span>error 次数：{{ errors }}</span>
    <button type="button" class="avatar-fallback-example__retry" @click="retry">换 src 重试</button>
  </div>
</template>

<style>
.avatar-fallback-example {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fit-space-12);
  align-items: center;
}
.avatar-fallback-example__retry {
  padding: var(--fit-space-4) var(--fit-space-12);
  border: var(--fit-border-width) solid var(--fit-color-border-control);
  border-radius: var(--fit-radius-sm);
  background: var(--fit-color-bg-surface);
  color: var(--fit-color-text-primary);
  cursor: pointer;
}
</style>
