<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitAiSources } from '../index'
import type { FitAiSource } from '../types'

const sources: FitAiSource[] = [
  { id: 's1', title: 'FitUI 2.0 设计系统规范', url: 'https://example.com/design-system' },
  { id: 's2', title: 'Vue 3.6 Vapor 渲染指南', url: '/guide/vapor' },
  { id: 's3', title: '站内知识库条目（无外链）' },
]

const clicked = ref('')

function onSourceClick(source: FitAiSource) {
  clicked.value = source.id
}
</script>

<template>
  <div class="sources-example">
    <FitAiSources
      :sources="sources"
      label="参考来源"
      data-testid="sources-basic"
      @source-click="onSourceClick"
    />
    <span class="sources-example__state" data-testid="sources-basic-state">{{ clicked }}</span>
  </div>
</template>

<style>
.sources-example {
  display: grid;
  grid-template-columns: minmax(0, 560px);
  gap: var(--fit-space-12);
  align-items: start;
}
.sources-example__state {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}
</style>
