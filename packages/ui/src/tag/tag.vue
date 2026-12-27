<script setup lang="ts" vapor>
import { computed, hasInjectionContext, inject, useSlots } from 'vue'
import { CONFIG_CONTEXT_KEY } from '@fit-internal/composables'
import type { FitSize } from '@fit-internal/theme'
import { useLocale } from '../locale'
import type { FitTagProps } from './types'

const {
  label,
  color = 'neutral',
  variant = 'solid',
  size: sizeProp,
  closable = false,
  disabled = false,
  round = false,
  hit = false,
  customColor,
} = defineProps<FitTagProps>()
const emit = defineEmits<{ close: []; click: [event: MouseEvent] }>()
const slots = useSlots()
const { messages } = useLocale()

const config = hasInjectionContext() ? inject(CONFIG_CONTEXT_KEY, null) : null
// 生效尺寸优先级：显式 props > ConfigProvider size > 默认 md（C01 设计参考第 3 条）
const size = computed<FitSize>(() => sizeProp ?? config?.size.value ?? 'md')

const rootClass = computed(() => [
  'fit-tag',
  `fit-tag--${color}`,
  `fit-tag--${variant}`,
  `fit-tag--${size.value}`,
  {
    'is-disabled': disabled,
    'is-round': round,
    'is-hit': hit,
  },
])

/**
 * customColor 前景自适应（WCAG AA）：solid 前景 token 随主题翻转，
 * 任意自定义底色无法同时满足明暗两态，故按相对亮度在黑/白间择优——
 * 亮度取白/黑对比度曲线交点 sqrt(1.05*0.05)-0.05，保证任意 hex 色 ≥4.5:1。
 * 仅支持 hex（#rgb/#rrggbb）；其余值保持变体前景（旧行为）。
 */
function customForeground(color: string): string | undefined {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color.trim())
  if (!m) return undefined
  let hex = m[0].slice(1)
  if (hex.length === 3)
    hex = hex
      .split('')
      .map((c) => c + c)
      .join('')
  const channel = (i: number) => {
    const v = Number.parseInt(hex.slice(i, i + 2), 16) / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  }
  const luminance = 0.2126 * channel(0) + 0.7152 * channel(2) + 0.0722 * channel(4)
  return luminance > Math.sqrt(1.05 * 0.05) - 0.05 ? '#000' : '#fff'
}

const rootStyle = computed(() => {
  if (!customColor) return undefined
  const color = customForeground(customColor)
  return { backgroundColor: customColor, borderColor: customColor, ...(color ? { color } : {}) }
})

// 根节点 click 恒发出（含 disabled，保持旧版行为）
function onClick(event: MouseEvent) {
  emit('click', event)
}

function onClose() {
  if (disabled) return
  emit('close')
}
</script>

<template>
  <span
    :class="rootClass"
    :style="rootStyle"
    :aria-disabled="disabled ? 'true' : undefined"
    @click="onClick"
  >
    <span v-if="slots.icon" class="fit-tag__icon" aria-hidden="true">
      <slot name="icon" />
    </span>
    <span class="fit-tag__label"><slot>{{ label }}</slot></span>
    <button
      v-if="closable"
      class="fit-tag__close"
      type="button"
      :aria-label="messages.tag.close"
      :disabled="disabled"
      @click.stop="onClose"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path
          d="M6 6l12 12M18 6L6 18"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
        />
      </svg>
    </button>
  </span>
</template>
