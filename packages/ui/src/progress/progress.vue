<script setup lang="ts" vapor>
import { computed } from 'vue'
import { useLocale } from '../locale'
import type { FitProgressProps } from './types'

const {
  percentage = 0,
  type = 'line',
  status,
  strokeWidth = 6,
  textInside = false,
  width = 126,
  showText = true,
  color,
  backgroundColor,
  format,
  indeterminate = false,
  duration = 3000,
  striped = false,
  stripedFlow = false,
  ariaLabel = undefined,
} = defineProps<FitProgressProps>()
const { messages } = useLocale()
const resolvedAriaLabel = computed(() => ariaLabel ?? messages.value.progress.ariaLabel)
const emit = defineEmits<{ click: [event: MouseEvent] }>()

const clamped = computed(() => Math.min(100, Math.max(0, percentage)))
const displayText = computed(() => format?.(clamped.value) ?? `${clamped.value}%`)

// 自定义进度色：字符串直用；数组按百分比取段；缺省走 status/默认语义色（CSS 变量）
const strokeColor = computed(() => {
  if (typeof color === 'string') return color
  if (Array.isArray(color) && color.length > 0) {
    const index = Math.min(color.length - 1, Math.floor((clamped.value / 100) * (color.length - 1)))
    return color[index]
  }
  return undefined
})

const trackColor = computed(() => backgroundColor ?? 'var(--fit-color-border)')

/* ---------- 环形/仪表盘几何（viewBox 0 0 100 100） ---------- */
const radius = computed(() => 50 - strokeWidth / 2)
const perimeter = computed(() => 2 * Math.PI * radius.value)
// dashboard 为 270° 弧（0.75 周长）
const arcLength = computed(() => (type === 'dashboard' ? perimeter.value * 0.75 : perimeter.value))
const dashoffset = computed(() =>
  indeterminate ? arcLength.value * 0.75 : arcLength.value * (1 - clamped.value / 100),
)

function polarToCartesian(angle: number): { x: number; y: number } {
  const rad = ((angle - 90) * Math.PI) / 180
  return { x: 50 + radius.value * Math.cos(rad), y: 50 + radius.value * Math.sin(rad) }
}

const pathD = computed(() => {
  const r = radius.value
  if (type === 'dashboard') {
    // 225° 起顺时针扫 270°（缺口朝下）
    const start = polarToCartesian(225)
    const end = polarToCartesian(225 + 270)
    return `M ${start.x} ${start.y} A ${r} ${r} 0 1 1 ${end.x} ${end.y}`
  }
  // 整圆：顶部起两段半圆弧
  return `M 50 ${50 - r} a ${r} ${r} 0 1 1 0 ${2 * r} a ${r} ${r} 0 1 1 0 ${-2 * r}`
})

const rootClass = computed(() => [
  'fit-progress',
  `fit-progress--${type}`,
  status ? `fit-progress--${status}` : undefined,
])

const innerClass = computed(() => ({
  'is-indeterminate': indeterminate,
  'is-striped': striped || stripedFlow,
  'is-striped-flow': stripedFlow,
}))

const innerStyle = computed(() => ({
  width: indeterminate ? undefined : `${clamped.value}%`,
  backgroundColor: strokeColor.value,
  animationDuration: indeterminate ? `${duration}ms` : undefined,
}))

const outerStyle = computed(() => ({
  height: `${strokeWidth}px`,
  backgroundColor,
}))

const circleStyle = computed(() => ({ width: `${width}px`, height: `${width}px` }))
const pathStyle = computed(() => ({
  animationDuration: indeterminate ? `${duration}ms` : undefined,
}))

function onClick(event: MouseEvent) {
  emit('click', event)
}
</script>

<template>
  <div
    :class="rootClass"
    role="progressbar"
    :aria-label="resolvedAriaLabel"
    aria-valuemin="0"
    aria-valuemax="100"
    :aria-valuenow="indeterminate ? undefined : clamped"
    @click="onClick"
  >
    <div v-if="type === 'line'" class="fit-progress__bar">
      <div class="fit-progress__outer" :style="outerStyle">
        <div class="fit-progress__inner" :class="innerClass" :style="innerStyle">
          <span v-if="showText && textInside" class="fit-progress__text-inner">
            <slot>{{ displayText }}</slot>
          </span>
        </div>
      </div>
      <span v-if="showText && !textInside" class="fit-progress__text">
        <slot>{{ displayText }}</slot>
      </span>
    </div>
    <div v-else class="fit-progress__circle" :style="circleStyle">
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <path
          class="fit-progress__track"
          :d="pathD"
          fill="none"
          :stroke="trackColor"
          :stroke-width="strokeWidth"
          stroke-linecap="round"
        />
        <path
          class="fit-progress__path"
          :class="{ 'is-indeterminate': indeterminate }"
          :d="pathD"
          fill="none"
          :stroke="strokeColor ?? 'var(--_fit-progress-color)'"
          :stroke-width="strokeWidth"
          stroke-linecap="round"
          :stroke-dasharray="`${arcLength} ${arcLength}`"
          :stroke-dashoffset="dashoffset"
          :style="pathStyle"
        />
      </svg>
      <span v-if="showText" class="fit-progress__text">
        <slot>{{ displayText }}</slot>
      </span>
    </div>
  </div>
</template>
