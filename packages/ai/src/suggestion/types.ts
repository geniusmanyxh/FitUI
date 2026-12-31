/** 推荐操作条目（后续问题或推荐操作）。 */
export interface FitAiSuggestionItem {
  /** 唯一标识。 */
  id: string
  /** 按钮文案（同时作为可访问名称）。 */
  label: string
  /** 辅助说明（可选）。 */
  description?: string
  /** 禁用单项（原生 disabled，不触发 select）。 */
  disabled?: boolean
}

/** FitAiSuggestion 属性（后续问题与推荐操作列表）。 */
export interface FitAiSuggestionProps {
  /** 推荐项列表（受控）。 */
  items: FitAiSuggestionItem[]
  /** 根节点无障碍名称，默认语言字典（zh-CN：「推荐操作」/ en-US：Suggestions）。 */
  label?: string
  /** 尺寸档位（sm/md/lg），默认 md（可继承 ConfigProvider）。 */
  size?: 'sm' | 'md' | 'lg'
}
