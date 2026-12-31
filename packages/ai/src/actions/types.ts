/** 操作条尺寸档位（与全局 FitSize 对齐；公开类型禁引用内部包，ADR-006 §2）。 */
export type FitAiActionsSize = 'sm' | 'md' | 'lg'

/** 反馈方向：赞 / 踩。 */
export type FitAiFeedback = 'up' | 'down'

/** 自定义操作项。 */
export interface FitAiActionItem {
  /** 唯一标识。 */
  id: string
  /** 按钮文案（同时作为可访问名称）。 */
  label: string
  /** 禁用单项操作。 */
  disabled?: boolean
  /** 危险操作（错误色强调）。 */
  danger?: boolean
}

/** FitAiActions 属性（消息操作条：复制、重试、反馈、自定义操作）。 */
export interface FitAiActionsProps {
  /** 待复制文本；为空/纯空白/未提供时隐藏复制按钮（其余操作不受影响）。 */
  content?: string
  /** 是否显示复制按钮，默认 true。 */
  copyable?: boolean
  /** 是否显示重试按钮，默认 true。 */
  retryable?: boolean
  /** 是否显示赞/踩反馈按钮，默认 true。 */
  feedbackable?: boolean
  /** 当前反馈（受控，支持 v-model:feedback）：'up' | 'down' | null，默认 null。 */
  feedback?: FitAiFeedback | null
  /** 自定义操作列表（渲染在内置按钮之后）。 */
  actions?: FitAiActionItem[]
  /** 禁用全部操作（含自定义操作与默认插槽透传），默认 false。 */
  disabled?: boolean
  /** 尺寸档位（sm/md/lg），默认 md（可继承 ConfigProvider）。 */
  size?: FitAiActionsSize
  /** 操作组无障碍名称（根节点 aria-label），默认语言字典（zh-CN：「消息操作」/ en-US：Message actions）。 */
  label?: string
}
