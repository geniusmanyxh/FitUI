<script setup lang="ts" vapor>
import { computed } from 'vue'
import type { FitSkeletonItemProps } from './types'

const { variant = 'text', width, height } = defineProps<FitSkeletonItemProps>()

// 数字转 px，字符串原样透传；未设置不输出内联尺寸
const sizeStyle = computed(() => ({
  width: typeof width === 'number' ? `${width}px` : width,
  height: typeof height === 'number' ? `${height}px` : height,
}))
</script>

<template>
  <div class="fit-skeleton-item" :class="`fit-skeleton-item--${variant}`" :style="sizeStyle">
    <svg
      v-if="variant === 'image'"
      class="fit-skeleton-item__placeholder"
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round">
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <circle cx="9" cy="10" r="1.6" />
        <path d="M3 17 l6 -5 4 3 4 -4 4 4" />
      </g>
    </svg>
  </div>
</template>
