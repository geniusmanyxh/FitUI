<script setup lang="ts" vapor>
import { computed, hasInjectionContext, inject, ref, watch } from 'vue'
import { CONFIG_CONTEXT_KEY } from '@fit-internal/composables'
import type { FitSize } from '@fit-internal/theme'
import { FitIcon } from '../icon'
import type { FitAvatarProps } from './types'

const {
  src,
  srcSet,
  alt = '',
  size: sizeProp,
  shape = 'circle',
  icon,
  text,
  fit = 'cover',
} = defineProps<FitAvatarProps>()
const emit = defineEmits<{ click: [event: MouseEvent]; error: [event: Event] }>()

const hasError = ref(false)
// src 变化重置错误态，重新尝试加载新图片
watch(
  () => src,
  () => {
    hasError.value = false
  },
)

const config = hasInjectionContext() ? inject(CONFIG_CONTEXT_KEY, null) : null
// 生效尺寸优先级：显式 props（含数字）> ConfigProvider size > 默认 md（C01 设计参考第 3 条）
const size = computed<FitSize | number>(() => sizeProp ?? config?.size.value ?? 'md')

const showImage = computed(() => !!src && !hasError.value)
const isPreset = computed(() => typeof size.value !== 'number')

const rootClass = computed(() => [
  'fit-avatar',
  `fit-avatar--${shape}`,
  isPreset.value ? `fit-avatar--${size.value}` : undefined,
])

// 数字尺寸：宽高为像素值，文字随尺寸折半缩放
const rootStyle = computed(() =>
  typeof size.value === 'number'
    ? { width: `${size.value}px`, height: `${size.value}px`, fontSize: `${size.value / 2}px` }
    : undefined,
)

function onError(event: Event) {
  hasError.value = true
  emit('error', event)
}

function onClick(event: MouseEvent) {
  emit('click', event)
}
</script>

<template>
  <span :class="rootClass" :style="rootStyle" @click="onClick">
    <img
      v-if="showImage"
      class="fit-avatar__img"
      :src="src"
      :srcset="srcSet"
      :alt="alt"
      :style="{ objectFit: fit }"
      @error="onError"
    />
    <span v-else-if="icon" class="fit-avatar__icon">
      <FitIcon :icon="icon" />
    </span>
    <span v-else-if="text" class="fit-avatar__text">{{ text }}</span>
    <slot v-else />
  </span>
</template>
