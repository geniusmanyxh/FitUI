/** 历史会话条目。 */
export interface FitAiConversation {
  /** 唯一标识。 */
  id: string
  /** 会话标题（同时作为按钮 title 属性完整文本）。 */
  title: string
  /** 分组名称（可选；同名字符串归入同一分组，纯空白视为未分组）。 */
  group?: string
  /** 最近更新时间戳（毫秒，可选；默认不渲染，经 item 插槽暴露）。 */
  updatedAt?: number
  /** 是否置顶（可选；置顶项在所属分组内排在前面并显示置顶标记）。 */
  pinned?: boolean
}

/** FitAiConversations 属性（历史会话列表：分组、切换、行内重命名）。 */
export interface FitAiConversationsProps {
  /** 会话列表（受控）。 */
  items: FitAiConversation[]
  /** 当前选中会话 id（受控，支持 v-model），默认 null。 */
  modelValue?: string | null
  /** 根节点无障碍名称，默认语言字典（zh-CN：「历史会话」/ en-US：Conversation history）。 */
  label?: string
  /** 是否允许行内重命名（显示重命名按钮），默认 false。 */
  renameable?: boolean
  /** 禁用全部交互（切换、重命名、分组折叠），默认 false。 */
  disabled?: boolean
}
