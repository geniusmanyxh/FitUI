<script setup lang="ts" vapor>
import { computed, provide } from 'vue'
import { BUTTON_GROUP_CONTEXT_KEY, type FitButtonGroupContext } from './context'
import type { FitButtonGroupProps } from './types'

const props = defineProps<FitButtonGroupProps>()

const context: FitButtonGroupContext = {
  size: computed(() => props.size),
  color: computed(() => props.color),
  variant: computed(() => props.variant),
  disabled: computed(() => props.disabled ?? false),
}
provide(BUTTON_GROUP_CONTEXT_KEY, context)
</script>

<template>
  <div class="fit-button-group" role="group">
    <slot />
  </div>
</template>
