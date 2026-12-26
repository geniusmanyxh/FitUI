<script setup lang="ts" vapor>
import { useConfig, useTheme } from '../../../packages/composables/src/index'
import type { ConsumerApi } from './helpers'

const { size, locale, primaryColor, resolvedTheme } = useConfig()
const { theme, isDark, setTheme, toggleTheme, dispose } = useTheme()

const emit = defineEmits<{ ready: [api: ConsumerApi] }>()
emit('ready', { setTheme, toggleTheme, dispose })
</script>

<template>
  <span class="consumer">
    <i class="consumer-size">{{ size }}</i>
    <i class="consumer-locale">{{ locale }}</i>
    <i class="consumer-theme">{{ theme }}</i>
    <i class="consumer-resolved">{{ resolvedTheme }}</i>
    <i class="consumer-dark">{{ isDark }}</i>
    <i class="consumer-primary">{{ primaryColor ?? '-' }}</i>
  </span>
</template>
