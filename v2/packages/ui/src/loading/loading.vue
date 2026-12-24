<script setup lang="ts" vapor>
import { computed, ref, useAttrs, useSlots, watch } from 'vue'
import { useConfig } from '@fit-internal/composables'
import { nextZIndex, useScrollLock } from '../overlay/index'
import Spinner from './spinner.vue'
import type { FitLoadingProps } from './types'

const {
  text = undefined,
  type = 'spin',
  size = 'md',
  fullscreen = false,
  lock = false,
  loading = true,
} = defineProps<FitLoadingProps>()
const attrs = useAttrs()
const slots = useSlots()
const config = useConfig()
const hasContent = computed(() => Boolean(slots.default))

// fullscreen：每次进入加载态经 nextZIndex 分配层级，根节点绑定 teleportProps 继承主题
const zIndex = ref<number>()
const fullscreenAttrs = computed(() => {
  const themed = config.teleportProps.value
  return {
    ...attrs,
    ...themed,
    style: { ...themed?.style, ...(zIndex.value !== undefined ? { zIndex: zIndex.value } : {}) },
  }
})
watch(
  () => loading,
  (active) => {
    if (active && fullscreen) zIndex.value = nextZIndex()
  },
  { immediate: true },
)

const scrollLock = useScrollLock()
watch(
  () => loading && fullscreen && lock,
  (active) => {
    if (active) scrollLock.lock()
    else scrollLock.unlock()
  },
  { immediate: true },
)
</script>

<template>
  <Teleport v-if="fullscreen" to="body">
    <div v-if="loading" class="fit-loading fit-loading--fullscreen" v-bind="fullscreenAttrs">
      <Spinner :type="type" :size="size" :text="text" />
    </div>
  </Teleport>
  <div
    v-else-if="hasContent"
    class="fit-loading-container"
    v-bind="attrs"
    :aria-busy="loading ? 'true' : undefined"
  >
    <slot />
    <div v-if="loading" class="fit-loading fit-loading--cover">
      <Spinner :type="type" :size="size" :text="text" />
    </div>
  </div>
  <div v-else-if="loading" class="fit-loading" v-bind="attrs">
    <Spinner :type="type" :size="size" :text="text" />
  </div>
</template>
