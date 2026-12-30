<script setup lang="ts" vapor>
import { FitAiMarkdown } from '../../../../packages/ai/src/markdown/index'
import { markdownPerfContent } from '../markdown-perf-state'
</script>

<template>
  <FitAiMarkdown :content="markdownPerfContent" />
</template>
