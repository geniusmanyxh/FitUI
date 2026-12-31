import type { FitAiActionsSize } from '../actions/types'

/** 附件状态：等待上传 / 上传中 / 完成 / 失败。 */
export type FitAiAttachmentStatus = 'pending' | 'uploading' | 'done' | 'error'

/** 附件条目（图片或文件）。 */
export interface FitAiAttachment {
  /** 唯一标识。 */
  id: string
  /** 文件名（同时作为主体按钮与移除按钮可访问名称）。 */
  name: string
  /** 文件大小（字节），按 B/KB/MB 格式化展示。 */
  size?: number
  /** MIME 类型；image/* 且 URL 安全时展示缩略图。 */
  type?: string
  /** 资源地址：仅 http/https 或站内相对路径会加载为缩略图，危险 URL 不渲染为资源。 */
  url?: string
  /** 上传状态，缺省视为 done（正常）。 */
  status?: FitAiAttachmentStatus
}

/** FitAiAttachments 属性（受控附件列表：图片/文件展示、移除、状态）。 */
export interface FitAiAttachmentsProps {
  /** 附件列表；为空且未提供 empty 插槽时隐藏根节点。 */
  items: FitAiAttachment[]
  /** 是否显示移除按钮，默认 false。 */
  removable?: boolean
  /** 禁用交互（选择与移除均不触发），默认 false。 */
  disabled?: boolean
  /** 可访问名称（根节点 aria-label），默认语言字典（zh-CN：「附件」/ en-US：Attachments）。 */
  label?: string
  /** 尺寸档位（sm/md/lg），默认 md（可继承 ConfigProvider）。 */
  size?: FitAiActionsSize | 'sm' | 'md' | 'lg'
}
