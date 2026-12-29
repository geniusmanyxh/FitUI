/** 来源引用条目。 */
export interface FitAiSource {
  /** 唯一标识。 */
  id: string
  /** 来源标题（同时作为链接/触发按钮的可访问名称）。 */
  title: string
  /** 来源地址：仅 http/https 绝对 URL 或站内相对路径渲染为外链，其余降级为仅事件触发。 */
  url?: string
  /** 文档摘要。 */
  snippet?: string
  /** 站点名称或域名。 */
  site?: string
}

/** FitAiSources 属性（来源引用列表：序号、标题、文档信息、引用跳转）。 */
export interface FitAiSourcesProps {
  /** 来源列表；为空且未提供 empty 插槽时隐藏根节点。 */
  sources: FitAiSource[]
  /** 可访问名称（根节点 aria-label），默认语言字典（zh-CN：「来源」/ en-US：Sources）。 */
  label?: string
  /** 默认最多展示条数（正整数向下取整）；超出时折叠并提供展开/收起按钮。 */
  max?: number
}
