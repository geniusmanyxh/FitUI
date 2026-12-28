<script setup lang="ts" vapor>
import FitButton from '../../button/button.vue'
import FitSpace from '../space.vue'

const { label = '初始', disabled = false } = defineProps<{
  label?: string
  disabled?: boolean
}>()
</script>

<template>
  <FitSpace split="/" data-testid="reactive">
    <FitButton :disabled="disabled">{{ label }}</FitButton>
    <span class="reactive-text" :title="label">{{ label }}</span>
  </FitSpace>
</template>
