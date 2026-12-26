<script setup lang="ts" vapor>
import { FitInput } from '../../../../packages/ui/src/input/index'
import { inputValue } from '../scenarios/state'

const items = Array.from({ length: 500 }, (_, i) => i + 1)
</script>

<template>
  <FitInput
    v-for="i in items"
    :key="i"
    :model-value="inputValue"
    @update:model-value="inputValue = $event"
  />
</template>
