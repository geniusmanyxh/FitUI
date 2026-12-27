<script setup lang="ts" vapor>
import { FitAiMarkdown } from '../../../../packages/ai/src/markdown/index'
import { markdownContent } from '../scenarios/state'
</script>

<template>
  <FitAiMarkdown :content="markdownContent" />
</template>
