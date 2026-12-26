<script setup lang="ts" vapor>
import { ref } from 'vue'
import type { FitSize, FitThemeMode } from '../../../packages/theme/src/index'
import { FitConfigProvider } from '../../../packages/ui/src/config-provider/index'
import Consumer from './consumer.vue'
import type { ConsumerApi } from './helpers'

const outerTheme = ref<FitThemeMode | undefined>(undefined)
const innerTheme = ref<FitThemeMode | undefined>(undefined)
const innerSize = ref<FitSize | undefined>(undefined)
const innerPrimary = ref<string | undefined>(undefined)
const api = ref<ConsumerApi | null>(null)

function onReady(next: ConsumerApi) {
  api.value = next
}

defineExpose({
  outerTheme,
  innerTheme,
  innerSize,
  innerPrimary,
  setTheme: (mode: FitThemeMode) => api.value!.setTheme(mode),
})
</script>

<template>
  <FitConfigProvider :theme="outerTheme" size="lg" locale="en-US" storage-key="cp-nested">
    <div class="outer-slot"><Consumer @ready="onReady" /></div>
    <FitConfigProvider :theme="innerTheme" :size="innerSize" :primary-color="innerPrimary">
      <div class="inner-slot"><Consumer /></div>
    </FitConfigProvider>
  </FitConfigProvider>
</template>
