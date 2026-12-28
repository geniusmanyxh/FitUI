<script setup lang="ts" vapor>
import { computed } from 'vue'
import type { FitGridItemProps } from './types'

const RESPONSIVE_KEYS = ['base', 'sm', 'md', 'lg', 'xl'] as const

const { span = 1, offset = 0 } = defineProps<FitGridItemProps>()
defineSlots<{ default?: () => unknown }>()

function normalizeSpan(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 1
  return Math.min(24, Math.max(1, Math.round(value)))
}

function normalizeOffset(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0
  return Math.min(23, Math.max(0, Math.round(value)))
}

const rootClass = computed(() => {
  const classes = ['fit-grid-item']
  if (typeof span === 'number') {
    classes.push(`fit-grid-item--span-${normalizeSpan(span)}`)
  } else if (span) {
    for (const key of RESPONSIVE_KEYS) {
      const value = span[key]
      if (value !== undefined) {
        const normalized = normalizeSpan(value)
        classes.push(
          key === 'base'
            ? `fit-grid-item--span-${normalized}`
            : `fit-grid-item--span-${key}-${normalized}`,
        )
      }
    }
  }
  if (typeof offset === 'number') {
    classes.push(`fit-grid-item--offset-${normalizeOffset(offset)}`)
  } else if (offset) {
    for (const key of RESPONSIVE_KEYS) {
      const value = offset[key]
      if (value !== undefined) {
        const normalized = normalizeOffset(value)
        classes.push(
          key === 'base'
            ? `fit-grid-item--offset-${normalized}`
            : `fit-grid-item--offset-${key}-${normalized}`,
        )
      }
    }
  }
  return classes
})
</script>

<template>
  <div :class="rootClass">
    <slot />
  </div>
</template>
