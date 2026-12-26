<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitMenu } from '../index'
import type { FitMenuItemData } from '../types'

const items: FitMenuItemData[] = [
  { key: 'home', label: '首页' },
  {
    key: 'docs',
    label: '文档',
    children: [
      { key: 'docs-guide', label: '指南' },
      { key: 'docs-api', label: 'API' },
    ],
  },
  { key: 'about', label: '关于' },
]
const clickActive = ref('home')
const hoverActive = ref('home')
</script>

<template>
  <div class="menu-horizontal-example">
    <FitMenu v-model="clickActive" :items="items" mode="horizontal" data-testid="menu-horizontal" />
    <span data-testid="menu-horizontal-state">{{ clickActive }}</span>
    <FitMenu
      v-model="hoverActive"
      :items="items"
      mode="horizontal"
      menu-trigger="hover"
      data-testid="menu-horizontal-hover"
    />
  </div>
</template>

<style>
.menu-horizontal-example {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-16);
}
</style>
