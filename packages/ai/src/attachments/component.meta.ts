/** FitAiAttachments 组件元数据（契约见 @fit-internal/generators FitComponentMeta）。 */
export default {
  name: 'FitAiAttachments',
  dir: 'attachments',
  category: 'data',
  description:
    'AI 附件列表：图片缩略图（alt/加载失败回退文件图标）与文件名称/大小格式化、pending/uploading/done/error 状态、安全 URL 校验、可移除与 item/empty 插槽',
  exports: ['FitAiAttachments'],
  docs: 'ai/attachments',
  examples: ['basic', 'status', 'removable'],
  status: 'stable',
}
