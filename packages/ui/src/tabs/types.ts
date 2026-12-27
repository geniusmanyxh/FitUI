/** 标签页唯一标识。 */
export type FitTabName = string | number

/** 标签页视觉类型（旧 default 更名 line；border-card 移除）。 */
export type FitTabsType = 'line' | 'card'

/** 数据驱动模式的标签项（name 为唯一标识，旧 key 字段移除）。 */
export interface FitTabItem {
  /** 唯一标识，同时作为具名插槽名。 */
  name: FitTabName
  /** 标签文字。 */
  label: string
  /** 是否禁用。 */
  disabled?: boolean
  /** 是否可关闭（undefined 继承 FitTabs closable）。 */
  closable?: boolean
  /** 是否延迟渲染（首次激活后保持挂载）。 */
  lazy?: boolean
}

/** FitTabs props。 */
export interface FitTabsProps {
  /** 数据驱动模式：提供后以具名插槽渲染面板；缺省走 FitTabPane 注册模式。 */
  tabs?: FitTabItem[]
  /** 当前激活标签名（v-model）。 */
  modelValue?: FitTabName
  /** 视觉类型，默认 line。 */
  type?: FitTabsType
  /** 标签是否可关闭。 */
  closable?: boolean
  /** 是否显示新增按钮。 */
  addable?: boolean
  /** 编辑态：同时启用 closable 与 addable。 */
  editable?: boolean
  /** 导航是否横向滚动。 */
  scrollable?: boolean
  /** 标签是否等宽拉伸。 */
  stretch?: boolean
  /** tablist 无障碍名称，默认语言字典（zh-CN：「标签页」/ en-US：Tabs）。 */
  ariaLabel?: string
  /** 切换前钩子：返回 false（或 resolve false）阻断切换。 */
  beforeLeave?: (newName: FitTabName, oldName: FitTabName) => boolean | Promise<boolean>
}

/** FitTabPane props。 */
export interface FitTabPaneProps {
  /** 标签文字。 */
  label: string
  /** 唯一标识，默认取 label。 */
  name?: FitTabName
  /** 是否禁用。 */
  disabled?: boolean
  /** 是否可关闭（undefined 继承 FitTabs closable）。 */
  closable?: boolean
  /** 是否延迟渲染（首次激活后保持挂载）。 */
  lazy?: boolean
}
