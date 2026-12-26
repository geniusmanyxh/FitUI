<script setup lang="ts" vapor>
import { computed, useSlots } from 'vue'
import type { FitBadgeProps } from './types'

const {
  value,
  max = 99,
  isDot = false,
  hidden = false,
  color = 'danger',
} = defineProps<FitBadgeProps>()
const emit = defineEmits<{ click: [event: MouseEvent] }>()
const slots = useSlots()

// 有 default 插槽即包裹模式：徽标绝对定位到子内容右上角
const isWrap = computed(() => !!slots.default)

const displayText = computed(() => {
  if (isDot) return ''
  if (value === undefined || value === null) return ''
  // 仅数值参与 max 溢出；字符串原样显示；0 照常显示（旧 showZero 默认 true）
  if (typeof value === 'number' && value > max) return `${max}+`
  return String(value)
})

const showContent = computed(() => !hidden && (isDot || displayText.value !== ''))

const rootClass = computed(() => ['fit-badge', `fit-badge--${color}`, { 'is-wrap': isWrap.value }])

function onClick(event: MouseEvent) {
  emit('click', event)
}
</script>

<template>
  <span :class="rootClass" @click="onClick">
    <slot />
    <sup
      v-if="showContent"
      class="fit-badge__content"
      :class="{ 'is-dot': isDot, 'is-fixed': isWrap }"
      :role="isDot ? undefined : 'status'"
      :aria-hidden="isDot ? 'true' : undefined"
    >
      {{ displayText }}
    </sup>
  </span>
</template>
