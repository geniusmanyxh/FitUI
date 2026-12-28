<script setup lang="ts" vapor>
import FitGrid from '../grid.vue'
import FitGridItem from '../grid-item.vue'

const {
  label = '初始',
  cols = 2,
  span = 1,
} = defineProps<{
  label?: string
  cols?: number
  span?: number
}>()
</script>

<template>
  <FitGrid :cols="cols" gap="sm" data-testid="reactive">
    <FitGridItem :span="span" data-testid="reactive-item">
      <span class="reactive-text" :title="label">{{ label }}</span>
    </FitGridItem>
    <FitGridItem data-testid="reactive-item-2"><span>固定</span></FitGridItem>
  </FitGrid>
</template>
