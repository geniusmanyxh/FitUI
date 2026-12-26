<script setup lang="ts" vapor>
import { FitSkeletonItem } from '../index'
</script>

<template>
  <div class="skeleton-item-example">
    <FitSkeletonItem variant="circle" />
    <FitSkeletonItem variant="button" />
    <FitSkeletonItem variant="h1" width="50%" />
    <FitSkeletonItem variant="h3" width="40%" />
    <FitSkeletonItem variant="p" />
    <FitSkeletonItem variant="caption" width="30%" />
    <FitSkeletonItem variant="rect" :height="80" />
    <FitSkeletonItem variant="image" class="skeleton-item-example__image" />
  </div>
</template>

<style>
.skeleton-item-example {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-12);
  align-items: flex-start;
  max-width: 420px;
}
.skeleton-item-example__image {
  max-width: 240px;
}
</style>
