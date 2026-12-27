<script setup lang="ts" vapor>
import { FitTag } from '../index'
import type { FitColor } from '@geniusmanyxh/fit-ui'

const colors: FitColor[] = ['neutral', 'primary', 'success', 'warning', 'danger', 'info']
</script>

<template>
  <div class="tag-example">
    <FitTag v-for="color in colors" :key="color" :color="color" :label="color" />
  </div>
</template>

<style>
.tag-example {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fit-space-8);
  align-items: center;
}
</style>
