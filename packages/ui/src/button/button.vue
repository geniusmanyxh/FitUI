<script setup lang="ts" vapor>
import { computed, hasInjectionContext, inject, useSlots, useTemplateRef } from 'vue'
import { CONFIG_CONTEXT_KEY } from '@fit-internal/composables'
import type { FitColor, FitSize, FitVariant } from '@fit-internal/theme'
import { BUTTON_GROUP_CONTEXT_KEY } from './context'
import type { FitButtonProps } from './types'

// disabled 显式 default: undefined，绕过 Boolean casting（缺省铸 false 会吞掉分组回退）
const {
  color: colorProp,
  variant: variantProp,
  size: sizeProp,
  type = 'button',
  disabled: disabledProp = undefined,
  loading = false,
  block = false,
  dashed = false,
} = defineProps<FitButtonProps>()
const emit = defineEmits<{ click: [event: MouseEvent] }>()
const slots = useSlots()

const group = hasInjectionContext() ? inject(BUTTON_GROUP_CONTEXT_KEY, null) : null
const config = hasInjectionContext() ? inject(CONFIG_CONTEXT_KEY, null) : null

// 生效值优先级：显式 props > ButtonGroup 上下文 > ConfigProvider（仅 size）> 组件默认
const color = computed<FitColor>(() => colorProp ?? group?.color.value ?? 'neutral')
const variant = computed<FitVariant>(() => variantProp ?? group?.variant.value ?? 'outline')
const size = computed<FitSize>(() => sizeProp ?? group?.size.value ?? config?.size.value ?? 'md')
const disabled = computed(() => disabledProp ?? group?.disabled.value ?? false)
const blocked = computed(() => disabled.value || loading)

const rootClass = computed(() => [
  'fit-button',
  `fit-button--${color.value}`,
  `fit-button--${variant.value}`,
  `fit-button--${size.value}`,
  {
    'is-loading': loading,
    'is-block': block,
    'is-dashed': dashed,
  },
])

function onClick(event: MouseEvent) {
  if (blocked.value) {
    event.preventDefault()
    event.stopPropagation()
    return
  }
  emit('click', event)
}

const rootRef = useTemplateRef<HTMLButtonElement>('root')
defineExpose({
  focus: () => rootRef.value?.focus(),
  blur: () => rootRef.value?.blur(),
})
</script>

<template>
  <button
    ref="root"
    :class="rootClass"
    :type="type"
    :disabled="disabled"
    :aria-disabled="loading ? 'true' : undefined"
    :aria-busy="loading ? 'true' : undefined"
    @click="onClick"
  >
    <svg v-if="loading" class="fit-button__spinner" viewBox="0 0 24 24" aria-hidden="true">
      <circle
        cx="12"
        cy="12"
        r="9"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-dasharray="42 15"
      />
    </svg>
    <span v-else-if="slots.icon" class="fit-button__icon" aria-hidden="true">
      <slot name="icon" />
    </span>
    <slot />
  </button>
</template>
