<script setup lang="ts" vapor>
import { FitAiAttachments } from '../index'
import type { FitAiAttachment } from '../types'

const items: FitAiAttachment[] = [
  {
    id: 'p1',
    name: '等待上传的合同.pdf',
    type: 'application/pdf',
    size: 4096,
    status: 'pending',
  },
  {
    id: 'u1',
    name: '上传中的图片.png',
    type: 'image/png',
    size: 1536000,
    url: '/media/uploading.png',
    status: 'uploading',
  },
  {
    id: 'd1',
    name: '已完成文档.md',
    type: 'text/markdown',
    size: 2048,
    status: 'done',
  },
  {
    id: 'e1',
    name: '上传失败的表格.xlsx',
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    size: 1048576,
    status: 'error',
  },
  {
    id: 's1',
    name: '危险地址图片.png',
    type: 'image/png',
    size: 1024,
    url: 'javascript:alert(1)',
    status: 'error',
  },
]
</script>

<template>
  <div class="attachments-status-example">
    <FitAiAttachments :items="items" label="附件状态" data-testid="attachments-status" />
  </div>
</template>

<style>
.attachments-status-example {
  display: grid;
  grid-template-columns: minmax(0, 640px);
  gap: var(--fit-space-12);
  align-items: start;
}
</style>
