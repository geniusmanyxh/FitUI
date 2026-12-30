<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitAiConversations } from '../index'
import type { FitAiConversation } from '../types'

const items: FitAiConversation[] = [
  { id: 'c1', title: '产品规划讨论', updatedAt: 1735600000000 },
  { id: 'c2', title: 'Vue Vapor 渲染排查', updatedAt: 1735590000000 },
  { id: 'c3', title: '季度复盘会议纪要', updatedAt: 1735000000000 },
  {
    id: 'c4',
    title: '一个非常非常长的会话标题用于验证截断省略与 title 属性完整展示',
    updatedAt: 1734900000000,
  },
]

const active = ref<string | null>('c1')
const selected = ref('c1')

function onSelect(item: FitAiConversation) {
  selected.value = item.id
}
</script>

<template>
  <div class="conversations-example">
    <FitAiConversations
      v-model="active"
      :items="items"
      data-testid="conversations-basic"
      @select="onSelect"
    />
    <span class="conversations-example__state" data-testid="conversations-basic-state">{{
      selected
    }}</span>
    <FitAiConversations
      :items="items"
      model-value="c2"
      disabled
      data-testid="conversations-disabled"
    />
  </div>
</template>

<style>
.conversations-example {
  display: grid;
  grid-template-columns: minmax(0, 320px);
  gap: var(--fit-space-12);
  align-items: start;
}
.conversations-example__state {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}
</style>
