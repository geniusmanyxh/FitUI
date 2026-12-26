<script setup lang="ts" vapor>
import { FitButton } from '../../../../packages/ui/src/button/index'
import { buttonLoading } from '../scenarios/state'

const items = Array.from({ length: 1000 }, (_, i) => i + 1)
</script>

<template>
  <FitButton v-for="i in items" :key="i" :loading="buttonLoading">按钮 {{ i }}</FitButton>
</template>
