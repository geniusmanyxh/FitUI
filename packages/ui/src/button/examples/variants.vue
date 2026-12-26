<script setup lang="ts" vapor>
import { FitButton } from '../index'

const colors = ['primary', 'neutral', 'success', 'warning', 'danger', 'info'] as const
const variants = ['solid', 'outline', 'soft', 'ghost', 'text'] as const
</script>

<template>
  <div class="btn-variants">
    <div v-for="variant in variants" :key="variant" class="btn-variants__row">
      <FitButton v-for="color in colors" :key="color" :color="color" :variant="variant">
        {{ color }}
      </FitButton>
    </div>
  </div>
</template>

<style>
.btn-variants {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-12);
}
.btn-variants__row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fit-space-8);
}
</style>
