<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitAiConversations } from '../index'
import type { FitAiConversation } from '../types'

const items: FitAiConversation[] = [
  {
    id: 'g1',
    title: 'Beta.3 组件契约梳理',
    group: '今天',
    pinned: true,
    updatedAt: 1735600000000,
  },
  { id: 'g2', title: 'Vue Vapor 渲染排查', group: '今天', updatedAt: 1735590000000 },
  { id: 'g3', title: '文档示例结构梳理', group: '昨天', updatedAt: 1735510000000 },
  { id: 'g4', title: '主题令牌核对', group: '更早', updatedAt: 1735000000000 },
]

const active = ref<string | null>('g1')
const selected = ref('g1')
const toggled = ref('')

function onSelect(item: FitAiConversation) {
  selected.value = item.id
}

function onGroupToggle(payload: { group: string; collapsed: boolean }) {
  toggled.value = `${payload.group}:${payload.collapsed ? 'collapsed' : 'expanded'}`
}
</script>

<template>
  <div class="conversations-groups-example">
    <FitAiConversations
      v-model="active"
      :items="items"
      data-testid="conversations-groups"
      @select="onSelect"
      @group-toggle="onGroupToggle"
    >
      <template #header>
        <span class="conversations-groups-example__header">历史会话</span>
      </template>
    </FitAiConversations>
    <div class="conversations-groups-example__state">
      <span>选中：<code data-testid="conversations-groups-state">{{ selected }}</code></span>
      <span>分组：<code data-testid="conversations-groups-toggle">{{ toggled }}</code></span>
    </div>
  </div>
</template>

<style>
.conversations-groups-example {
  display: grid;
  grid-template-columns: minmax(0, 320px);
  gap: var(--fit-space-12);
  align-items: start;
}
.conversations-groups-example__header {
  color: var(--fit-color-text-primary);
  font-size: var(--fit-text-title-size);
  line-height: var(--fit-text-title-line-height);
  font-weight: var(--fit-font-weight-semibold);
}
.conversations-groups-example__state {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fit-space-12);
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}
.conversations-groups-example__state code {
  color: var(--fit-color-text-primary);
  font-family: var(--fit-font-family-code);
}
</style>
