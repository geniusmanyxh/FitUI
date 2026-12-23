<script setup lang="ts" vapor>
import { ref } from 'vue'
import type { FitSize, FitThemeMode } from '../../../packages/theme/src/index'
import { FitConfigProvider } from '../../../packages/ui/src/config-provider/index'
import Consumer from './consumer.vue'
import type { ConsumerApi } from './helpers'

withDefaults(defineProps<{ storageKey?: string }>(), { storageKey: 'cp-basic' })

const theme = ref<FitThemeMode | undefined>(undefined)
const size = ref<FitSize | undefined>(undefined)
const primaryColor = ref<string | undefined>(undefined)
const locale = ref<string | undefined>(undefined)
const api = ref<ConsumerApi | null>(null)

function onReady(next: ConsumerApi) {
  api.value = next
}

defineExpose({
  theme,
  size,
  primaryColor,
  locale,
  setTheme: (mode: FitThemeMode) => api.value!.setTheme(mode),
  toggleTheme: () => api.value!.toggleTheme(),
  dispose: () => api.value!.dispose(),
})
</script>

<template>
  <FitConfigProvider
    :theme="theme"
    :size="size"
    :primary-color="primaryColor"
    :locale="locale"
    :storage-key="storageKey"
  >
    <Consumer @ready="onReady" />
  </FitConfigProvider>
</template>
