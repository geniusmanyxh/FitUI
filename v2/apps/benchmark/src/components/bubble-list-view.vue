<script setup lang="ts" vapor>
import { FitAiBubbleList } from '../../../../packages/ai/src/bubble-list/index'
import { makeMessages } from '../scenarios/data'

const items = makeMessages(500)
</script>

<template>
  <FitAiBubbleList :items="items" />
</template>
