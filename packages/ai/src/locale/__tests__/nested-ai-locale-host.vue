<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitAiConfigProvider } from '../index'
import AiLocaleConsumer from './ai-locale-consumer.vue'

const outerLocale = ref<string | undefined>('en-US')
const innerLocale = ref<string | undefined>(undefined)

defineExpose({ outerLocale, innerLocale })
</script>

<template>
  <FitAiConfigProvider :locale="outerLocale">
    <div class="outer-slot"><AiLocaleConsumer /></div>
    <FitAiConfigProvider :locale="innerLocale">
      <div class="inner-slot"><AiLocaleConsumer /></div>
    </FitAiConfigProvider>
  </FitAiConfigProvider>
</template>
