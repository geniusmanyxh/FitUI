<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitAiSources } from '../index'
import type { FitAiSource } from '../types'

const sources: FitAiSource[] = [
  {
    id: 'r1',
    title: 'FitUI 2.0 全面重构与多智能体协同开发计划',
    url: 'https://example.com/fitui-plan',
    site: 'fit-ui.dev',
    snippet: '介绍 Beta.3 AI 组件体系升级范围与验收标准。',
  },
  {
    id: 'r2',
    title: 'ADR-012 Beta.3 AI 组件体系升级契约',
    url: 'https://example.com/adr-012',
    site: 'fit-ui.dev',
    snippet: '定义 FitAiActions / FitAiSources / FitAiAttachments 的公开契约。',
  },
  {
    id: 'r3',
    title: 'Vue 3.6 Vapor 渲染指南',
    url: '/guide/vapor',
    site: '本地文档',
    snippet: 'Vapor 原生渲染与自动导入说明。',
  },
  {
    id: 'r4',
    title: '设计系统规范',
    url: '/guide/introduction',
    site: '本地文档',
    snippet: '设计令牌与语义变量使用规范。',
  },
]

const clicked = ref('')

function onSourceClick(source: FitAiSource) {
  clicked.value = source.id
}
</script>

<template>
  <div class="sources-rich-example">
    <FitAiSources
      :sources="sources"
      :max="2"
      label="详细来源"
      data-testid="sources-rich"
      @source-click="onSourceClick"
    />
    <span class="sources-rich-example__state" data-testid="sources-rich-state">{{ clicked }}</span>
  </div>
</template>

<style>
.sources-rich-example {
  display: grid;
  grid-template-columns: minmax(0, 640px);
  gap: var(--fit-space-12);
  align-items: start;
}
.sources-rich-example__state {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}
</style>
