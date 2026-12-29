<script setup lang="ts" vapor>
import { FitAvatar } from '../index'
import type { FitSize } from '@geniusmanyxh/fit-ui'

const sizes: FitSize[] = ['sm', 'md', 'lg']
</script>

<template>
  <div class="avatar-example">
    <FitAvatar
      src="https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png"
      alt="示例用户头像"
    />
    <FitAvatar v-for="s in sizes" :key="s" :size="s" text="用户" />
    <FitAvatar :size="64" text="自定义" />
    <FitAvatar shape="square" text="方" />
  </div>
</template>

<style>
.avatar-example {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fit-space-12);
  align-items: center;
}
</style>
