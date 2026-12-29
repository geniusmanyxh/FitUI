<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitAiSources } from '../index'
import type { FitAiSource } from '../types'

const sources: FitAiSource[] = [
  { id: 'u1', title: '安全 HTTPS 来源', url: 'https://example.com/safe', site: 'example.com' },
  { id: 'u2', title: '危险 javascript: 协议', url: 'javascript:alert(1)' },
  { id: 'u3', title: '危险 data: 协议', url: 'data:text/html,<script>alert(1)<' + '/script>' },
  { id: 'u4', title: '站内相对路径', url: '/guide/introduction' },
  { id: 'u5', title: '无链接来源（仅事件）' },
]

const clicked = ref('')

function onSourceClick(source: FitAiSource) {
  clicked.value = source.id
}
</script>

<template>
  <div class="sources-unsafe-example">
    <FitAiSources
      :sources="sources"
      label="安全校验来源"
      data-testid="sources-unsafe"
      @source-click="onSourceClick"
    />
    <span class="sources-unsafe-example__state" data-testid="sources-unsafe-state">{{
      clicked
    }}</span>
  </div>
</template>

<style>
.sources-unsafe-example {
  display: grid;
  grid-template-columns: minmax(0, 560px);
  gap: var(--fit-space-12);
  align-items: start;
}
.sources-unsafe-example__state {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}
</style>
