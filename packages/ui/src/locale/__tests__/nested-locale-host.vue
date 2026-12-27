<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitConfigProvider } from '../../config-provider/index'
import LocaleConsumer from './locale-consumer.vue'

const outerLocale = ref<string | undefined>('en-US')
const innerLocale = ref<string | undefined>(undefined)

defineExpose({ outerLocale, innerLocale })
</script>

<template>
  <FitConfigProvider :locale="outerLocale">
    <div class="outer-slot"><LocaleConsumer /></div>
    <FitConfigProvider :locale="innerLocale">
      <div class="inner-slot"><LocaleConsumer /></div>
    </FitConfigProvider>
  </FitConfigProvider>
</template>
