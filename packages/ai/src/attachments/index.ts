/**
 * FitAiAttachments — AI 附件列表（图片/文件展示、移除、状态）。
 * 样式关联：语义 tokens 明暗自适应；危险 URL 不渲染为可加载资源。
 */
import './style/index.css'

export { default as FitAiAttachments } from './attachments.vue'
export type { FitAiAttachment, FitAiAttachmentsProps, FitAiAttachmentStatus } from './types'
