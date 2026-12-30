<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitAiAttachments } from '../index'
import type { FitAiAttachment } from '../types'

const items: FitAiAttachment[] = [
  {
    id: 'a1',
    name: '产品截图.png',
    type: 'image/png',
    size: 204800,
    url: '/media/fitui-shot.png',
    status: 'done',
  },
  {
    id: 'a2',
    name: '需求文档.pdf',
    type: 'application/pdf',
    size: 2621440,
    status: 'done',
  },
  {
    id: 'a3',
    name: '会议纪要.docx',
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    size: 51200,
    status: 'done',
  },
]

const selected = ref('')

function onSelect(item: FitAiAttachment) {
  selected.value = item.id
}
</script>

<template>
  <div class="attachments-example">
    <FitAiAttachments
      :items="items"
      label="基础附件"
      data-testid="attachments-basic"
      @select="onSelect"
    />
    <span class="attachments-example__state" data-testid="attachments-basic-state">{{
      selected
    }}</span>
    <FitAiAttachments
      :items="items.slice(0, 1)"
      size="sm"
      label="小尺寸附件"
      data-testid="attachments-sm"
    />
    <FitAiAttachments
      :items="items.slice(0, 1)"
      size="lg"
      label="大尺寸附件"
      data-testid="attachments-lg"
    />
    <FitAiAttachments
      :items="items.slice(0, 1)"
      disabled
      label="禁用附件"
      data-testid="attachments-disabled"
    />
  </div>
</template>

<style>
.attachments-example {
  display: grid;
  grid-template-columns: minmax(0, 640px);
  gap: var(--fit-space-12);
  align-items: start;
}
.attachments-example__state {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}
</style>
