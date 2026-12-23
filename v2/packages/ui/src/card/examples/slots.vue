<script setup lang="ts" vapor>
import { FitButton } from '../../button'
import { FitCard } from '../index'
</script>

<template>
  <div class="card-slots-example">
    <FitCard shadow="hover" hoverable>
      <template #cover>
        <svg viewBox="0 0 360 120" aria-hidden="true" class="card-slots-example__cover">
          <rect width="360" height="120" fill="currentColor" opacity="0.12" />
          <circle cx="180" cy="60" r="28" fill="currentColor" opacity="0.3" />
        </svg>
      </template>
      <template #header>插槽标题</template>
      <template #extra>
        <FitButton size="sm" variant="ghost">更多</FitButton>
      </template>
      封面 / 标题 / 额外操作 / 底部插槽齐备的完整卡片。
      <template #footer>
        <FitButton size="sm" color="primary" variant="soft">操作</FitButton>
      </template>
    </FitCard>
  </div>
</template>

<style>
.card-slots-example {
  max-width: 360px;
}
.card-slots-example__cover {
  display: block;
  width: 100%;
  color: var(--fit-color-primary);
}
</style>
