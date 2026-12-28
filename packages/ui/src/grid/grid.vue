<script setup lang="ts" vapor>
import { computed } from 'vue'
import type { FitGridGap, FitGridProps } from './types'

type GapPreset = 'sm' | 'md' | 'lg'
type ResolvedGap = { kind: 'preset'; value: GapPreset } | { kind: 'px'; value: number }

const RESPONSIVE_KEYS = ['base', 'sm', 'md', 'lg', 'xl'] as const

const { cols = 12, gap = 'md', rowGap, columnGap } = defineProps<FitGridProps>()
defineSlots<{ default?: () => unknown }>()

function normalizeCols(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 12
  return Math.min(24, Math.max(1, Math.round(value)))
}

function resolveGap(value: FitGridGap | undefined): ResolvedGap | undefined {
  if (value === 'sm' || value === 'md' || value === 'lg') return { kind: 'preset', value }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return { kind: 'px', value: Math.max(0, value) }
  }
  return undefined
}

const resolvedGap = computed<ResolvedGap>(() => resolveGap(gap) ?? { kind: 'preset', value: 'md' })
const resolvedRowGap = computed<ResolvedGap>(() => resolveGap(rowGap) ?? resolvedGap.value)
const resolvedColumnGap = computed<ResolvedGap>(() => resolveGap(columnGap) ?? resolvedGap.value)

const rootClass = computed(() => {
  const classes = ['fit-grid']
  if (typeof cols === 'number') {
    classes.push(`fit-grid--cols-${normalizeCols(cols)}`)
  } else if (cols) {
    for (const key of RESPONSIVE_KEYS) {
      const value = cols[key]
      if (value !== undefined) {
        const normalized = normalizeCols(value)
        classes.push(
          key === 'base' ? `fit-grid--cols-${normalized}` : `fit-grid--cols-${key}-${normalized}`,
        )
      }
    }
  }
  if (resolvedRowGap.value.kind === 'preset') {
    classes.push(`fit-grid--row-gap-${resolvedRowGap.value.value}`)
  }
  if (resolvedColumnGap.value.kind === 'preset') {
    classes.push(`fit-grid--column-gap-${resolvedColumnGap.value.value}`)
  }
  return classes
})

const rootStyle = computed(() => {
  const style: Record<string, string> = {}
  if (resolvedRowGap.value.kind === 'px') {
    style['--_fit-grid-row-gap'] = `${resolvedRowGap.value.value}px`
  }
  if (resolvedColumnGap.value.kind === 'px') {
    style['--_fit-grid-column-gap'] = `${resolvedColumnGap.value.value}px`
  }
  return Object.keys(style).length > 0 ? style : undefined
})
</script>

<template>
  <div :class="rootClass" :style="rootStyle">
    <slot />
  </div>
</template>
