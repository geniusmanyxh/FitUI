<script setup lang="ts" vapor>
import { computed, useSlots } from 'vue'
import type { FitDividerProps } from './types'

const {
  direction = 'horizontal',
  lineStyle = 'solid',
  contentPosition = 'center',
} = defineProps<FitDividerProps>()
const slots = useSlots()

// 垂直分隔不支持文字
const withText = computed(() => direction === 'horizontal' && !!slots.default)

const rootClass = computed(() => [
  'fit-divider',
  `fit-divider--${direction}`,
  `fit-divider--${lineStyle}`,
  {
    'is-with-text': withText.value,
    [`fit-divider--text-${contentPosition}`]: withText.value,
  },
])
</script>

<template>
  <div
    :class="rootClass"
    role="separator"
    :aria-orientation="direction === 'vertical' ? 'vertical' : undefined"
  >
    <span v-if="withText" class="fit-divider__text">
      <slot />
    </span>
  </div>
</template>
