<script setup lang="ts" vapor>
import type { FitProbeCRowProps } from './types'

withDefaults(defineProps<FitProbeCRowProps>(), { text: '' })
</script>

<template>
  <div class="fit-probe-c__row">{{ text }}</div>
</template>
