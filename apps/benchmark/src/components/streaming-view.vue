<script setup lang="ts" vapor>
import { FitAiBubble } from '../../../../packages/ai/src/bubble/index'
import { streamMessage } from '../scenarios/state'
</script>

<template>
  <FitAiBubble :message="streamMessage" />
</template>
