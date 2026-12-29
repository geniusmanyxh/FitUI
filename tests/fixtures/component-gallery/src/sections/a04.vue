<script setup lang="ts" vapor>
// A04 分片：FitAiActions / FitAiSources / FitAiAttachments 展示矩阵（尺寸 × 状态 × 明暗）。
// 静态摆拍：无计时器/复制瞬态，交互由 e2e 覆盖；主题由外层 app.vue 驱动。
// 图片使用画廊 public/a04-photo.svg 本地资源，保证整页与分片基准加载确定性。
import { FitAiActions } from '../../../../../packages/ai/src/actions'
import { FitAiAttachments } from '../../../../../packages/ai/src/attachments'
import { FitAiSources } from '../../../../../packages/ai/src/sources'
import type { FitAiActionItem } from '../../../../../packages/ai/src/actions/types'
import type { FitAiAttachment } from '../../../../../packages/ai/src/attachments/types'
import type { FitAiSource } from '../../../../../packages/ai/src/sources/types'

const customActions: FitAiActionItem[] = [
  { id: 'share', label: '分享' },
  { id: 'delete', label: '删除', danger: true },
  { id: 'export', label: '导出', disabled: true },
]

const safeSources: FitAiSource[] = [
  {
    id: 's1',
    title: 'FitUI 2.0 设计系统规范',
    url: 'https://example.com/design',
    site: 'fit-ui.dev',
    snippet: '设计令牌与语义变量使用规范。',
  },
  {
    id: 's2',
    title: 'Vue 3.6 Vapor 渲染指南',
    url: '/guide/vapor',
    site: '本地文档',
    snippet: 'Vapor 原生渲染与自动导入说明。',
  },
  {
    id: 's3',
    title: 'ADR-012 Beta.3 AI 组件契约',
    url: 'https://example.com/adr-012',
    site: 'fit-ui.dev',
    snippet: '定义消息级辅助组件的公开契约。',
  },
]

const mixedSources: FitAiSource[] = [
  ...safeSources.slice(0, 1),
  { id: 'u1', title: '危险 javascript: 协议', url: 'javascript:alert(1)' },
  { id: 'u2', title: '危险 data: 协议', url: 'data:text/html,<script>alert(1)<' + '/script>' },
  { id: 'u3', title: '无链接来源（仅事件）' },
]

const attachments: FitAiAttachment[] = [
  {
    id: 'a1',
    name: '产品截图.png',
    type: 'image/png',
    size: 204800,
    url: '/a04-photo.svg',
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

const statusItems: FitAiAttachment[] = [
  { id: 'p1', name: '等待上传.pdf', type: 'application/pdf', size: 4096, status: 'pending' },
  {
    id: 'u1',
    name: '上传中的图片.png',
    type: 'image/png',
    size: 1536000,
    status: 'uploading',
  },
  {
    id: 'e1',
    name: '上传失败.xlsx',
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
  <div data-testid="gallery-a04">
    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">Actions 尺寸 × 反馈 × 自定义</h2>
      <div class="fit-gallery__row">
        <span class="fit-gallery__label">md</span>
        <FitAiActions
          content="消息操作条展示内容"
          label="画廊操作条 md"
          data-testid="gallery-actions-md"
        />
        <FitAiActions
          content="已点赞"
          feedback="up"
          label="画廊已点赞"
          data-testid="gallery-actions-up"
        />
        <FitAiActions
          content="已点踩"
          feedback="down"
          label="画廊已点踩"
          data-testid="gallery-actions-down"
        />
      </div>
      <div class="fit-gallery__row">
        <span class="fit-gallery__label">尺寸</span>
        <FitAiActions
          content="sm"
          size="sm"
          label="画廊操作条 sm"
          data-testid="gallery-actions-sm"
        />
        <FitAiActions
          content="lg"
          size="lg"
          label="画廊操作条 lg"
          data-testid="gallery-actions-lg"
        />
        <FitAiActions
          content="禁用"
          disabled
          label="画廊禁用操作"
          data-testid="gallery-actions-disabled"
        />
      </div>
      <div class="fit-gallery__row">
        <span class="fit-gallery__label">自定义</span>
        <FitAiActions
          content="自定义操作"
          :actions="customActions"
          label="画廊自定义操作"
          data-testid="gallery-actions-custom"
        />
      </div>
    </section>

    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">Sources 文档信息 × 折叠 × 安全 URL</h2>
      <div class="gallery-a04-sources">
        <FitAiSources
          :sources="safeSources"
          :max="2"
          label="画廊折叠来源"
          data-testid="gallery-sources-collapsed"
        />
        <FitAiSources
          :sources="mixedSources"
          label="画廊安全校验来源"
          data-testid="gallery-sources-mixed"
        />
      </div>
    </section>

    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">Attachments 图片 × 文件 × 状态 × 移除</h2>
      <div class="gallery-a04-attachments">
        <FitAiAttachments
          :items="attachments"
          removable
          label="画廊可移除附件"
          data-testid="gallery-attachments-basic"
        />
        <FitAiAttachments
          :items="statusItems"
          label="画廊附件状态"
          data-testid="gallery-attachments-status"
        />
        <FitAiAttachments
          :items="attachments.slice(0, 1)"
          disabled
          label="画廊禁用附件"
          data-testid="gallery-attachments-disabled"
        />
        <FitAiAttachments :items="[]" label="画廊空附件" data-testid="gallery-attachments-empty">
          <template #empty>
            <span class="gallery-a04-empty">暂无附件</span>
          </template>
        </FitAiAttachments>
      </div>
    </section>
  </div>
</template>

<style>
.gallery-a04-sources,
.gallery-a04-attachments {
  display: grid;
  grid-template-columns: minmax(0, 560px);
  gap: var(--fit-space-12);
  align-items: start;
}
.gallery-a04-empty {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}
</style>
