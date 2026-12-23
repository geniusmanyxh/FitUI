<script setup lang="ts" vapor>
import { useTheme } from '../../../packages/composables/src/index'

const { isDark, toggleTheme } = useTheme()
</script>

<template>
  <button type="button" class="theme-toggle" aria-label="切换主题" @click="toggleTheme">
    {{ isDark ? '暗色' : '亮色' }}
  </button>
</template>

<style scoped>
.theme-toggle {
  height: var(--fit-control-height-md, 32px);
  padding: 0 var(--fit-space-12, 12px);
  border: var(--fit-border-width, 1px) solid var(--fit-color-border, #d0d0d0);
  border-radius: var(--fit-radius-md, 6px);
  background: var(--fit-color-bg-surface, #fff);
  color: var(--fit-color-text-primary, #1f2329);
  cursor: pointer;
}
</style>
