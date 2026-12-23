<script setup lang="ts" vapor>
import { ref } from 'vue'
import type { FitThemeMode } from '../../../packages/theme/src/index'
import { FitConfigProvider } from '../../../packages/ui/src/config-provider/index'
import Overlay from './overlay.vue'

const theme = ref<FitThemeMode | undefined>('dark')
const primaryColor = ref<string | undefined>(undefined)

defineExpose({ theme, primaryColor })
</script>

<template>
  <FitConfigProvider :theme="theme" :primary-color="primaryColor" storage-key="cp-teleport">
    <Overlay />
  </FitConfigProvider>
</template>
