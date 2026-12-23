<script setup lang="ts" vapor>
import type { FitProbeAProps } from './types'

withDefaults(defineProps<FitProbeAProps>(), { label: 'probe-a' })
</script>

<template>
  <button type="button" class="fit-probe-a">{{ label }}</button>
</template>
