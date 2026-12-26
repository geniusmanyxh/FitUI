<script setup lang="ts" vapor>
import { FitButton } from '../../../../packages/ui/src/button/index'

const items = Array.from({ length: 1000 }, (_, i) => i + 1)
</script>

<template>
  <FitButton v-for="i in items" :key="i">按钮 {{ i }}</FitButton>
</template>
