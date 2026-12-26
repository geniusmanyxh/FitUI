<script setup lang="ts" vapor>
import FitProbeCRow from './fit-probe-c-row.vue'
import type { FitProbeCProps } from './types'

withDefaults(defineProps<FitProbeCProps>(), { rows: () => [] })
</script>

<template>
  <div class="fit-probe-c">
    <FitProbeCRow v-for="(row, index) in rows" :key="index" :text="row" />
  </div>
</template>
