<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitTabs, FitTabPane } from '../index'
import type { FitTabItem, FitTabName } from '../types'

// 可编辑标签：addable 新增、closable 移除
let seed = 3
const editableTabs = ref<FitTabItem[]>([
  { name: 't1', label: '标签一' },
  { name: 't2', label: '标签二' },
  { name: 't3', label: '标签三' },
])
const editableActive = ref<string | number>('t1')
function addTab() {
  const name = `t${++seed}`
  editableTabs.value = [...editableTabs.value, { name, label: `标签${seed}` }]
  editableActive.value = name
}
function removeTab(name: FitTabName) {
  const index = editableTabs.value.findIndex((tab) => tab.name === name)
  if (index < 0) return
  editableTabs.value = editableTabs.value.filter((tab) => tab.name !== name)
  if (editableActive.value === name) {
    editableActive.value = editableTabs.value[Math.max(0, index - 1)]?.name ?? ''
  }
}

// lazy：首次激活才渲染，之后保持挂载
const lazyTabs: FitTabItem[] = [
  { name: 'first', label: '即时' },
  { name: 'second', label: '懒加载', lazy: true },
]
const lazyActive = ref<string | number>('first')
</script>

<template>
  <div class="tabs-features-example">
    <FitTabs
      v-model="editableActive"
      closable
      addable
      data-testid="tabs-features"
      @tab-add="addTab"
      @tab-remove="removeTab"
    >
      <FitTabPane v-for="tab in editableTabs" :key="tab.name" :name="tab.name" :label="tab.label">
        {{ tab.label }}的内容
      </FitTabPane>
    </FitTabs>
    <span data-testid="tabs-features-count">{{ editableTabs.length }}</span>

    <FitTabs v-model="lazyActive" :tabs="lazyTabs" data-testid="tabs-features-lazy">
      <template #first>即时面板</template>
      <template #second>懒加载面板</template>
    </FitTabs>
    <span data-testid="tabs-features-lazy-state">{{ lazyActive }}</span>
  </div>
</template>

<style>
.tabs-features-example {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-16);
}
</style>
