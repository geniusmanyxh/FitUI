<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitAiAttachments } from '../index'
import type { FitAiAttachment } from '../types'

const initial: FitAiAttachment[] = [
  { id: 'r1', name: '季度报告.pdf', type: 'application/pdf', size: 3145728, status: 'done' },
  {
    id: 'r2',
    name: '封面图.png',
    type: 'image/png',
    size: 204800,
    url: '/media/cover.png',
    status: 'done',
  },
  {
    id: 'r3',
    name: '数据表.xlsx',
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    size: 98304,
    status: 'done',
  },
]

const items = ref<FitAiAttachment[]>([...initial])
const removed = ref('')

function onRemove(item: FitAiAttachment) {
  removed.value = item.id
  items.value = items.value.filter((entry) => entry.id !== item.id)
}
</script>

<template>
  <div class="attachments-removable-example">
    <FitAiAttachments
      :items="items"
      removable
      label="可移除附件"
      data-testid="attachments-removable"
      @remove="onRemove"
    />
    <span class="attachments-removable-example__state" data-testid="attachments-removable-state">{{
      removed
    }}</span>
    <FitAiAttachments
      :items="initial"
      removable
      disabled
      label="禁用移除"
      data-testid="attachments-removable-disabled"
    />
  </div>
</template>

<style>
.attachments-removable-example {
  display: grid;
  grid-template-columns: minmax(0, 640px);
  gap: var(--fit-space-12);
  align-items: start;
}
.attachments-removable-example__state {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}
</style>
