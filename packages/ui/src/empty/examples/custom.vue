<script setup lang="ts" vapor>
import { FitButton } from '../../button'
import { FitEmpty } from '../index'
</script>

<template>
  <FitEmpty>
    <template #image>
      <svg viewBox="0 0 48 48" width="72" height="72" aria-hidden="true" class="empty-custom-icon">
        <g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
          <circle cx="21" cy="21" r="12" />
          <path d="M30 30 L40 40" />
        </g>
      </svg>
    </template>
    <template #description>没有找到相关内容，换个关键词试试</template>
    <FitButton color="primary" variant="soft">重新搜索</FitButton>
  </FitEmpty>
</template>

<style>
.empty-custom-icon {
  color: var(--fit-color-primary);
}
</style>
