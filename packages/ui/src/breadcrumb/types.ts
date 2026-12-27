/** 路由集成契约：经可选 prop 注入（禁全局 Router 访问），兼容 vue-router 实例。 */
export interface FitBreadcrumbRouter {
  push: (to: string | Record<string, unknown>) => void
  replace: (to: string | Record<string, unknown>) => void
}

/** 数据驱动模式的面包屑项。 */
export interface FitBreadcrumbItemData {
  /** 显示文字（可被 item 作用域插槽/默认插槽覆盖）。 */
  label?: string
  /** 路由目标：字符串直接渲染 href；对象需配合 router 注入。 */
  to?: string | Record<string, unknown>
  /** 原生链接地址（优先于 to）。 */
  href?: string
  /** router 导航时是否使用 replace。 */
  replace?: boolean
  /** 是否禁用。 */
  disabled?: boolean
}

/** FitBreadcrumb props（旧 separatorIcon 移除，改用 separator 插槽）。 */
export interface FitBreadcrumbProps {
  /** 分隔符文本，默认 "/"（可被 separator 插槽覆盖）。 */
  separator?: string
  /** 数据驱动模式：提供后渲染各项；缺省走 FitBreadcrumbItem 注册模式。 */
  items?: FitBreadcrumbItemData[]
  /** 可选路由集成注入；缺省时 to 对象降级为纯文本。 */
  router?: FitBreadcrumbRouter
  /** nav 无障碍名称，默认语言字典（zh-CN：「面包屑」/ en-US：Breadcrumb）。 */
  ariaLabel?: string
}

/** FitBreadcrumbItem props（内容经默认插槽，label 为文字回退）。 */
export interface FitBreadcrumbItemProps {
  /** 显示文字（可被默认插槽覆盖）。 */
  label?: string
  /** 路由目标。 */
  to?: string | Record<string, unknown>
  /** 原生链接地址（优先于 to）。 */
  href?: string
  /** router 导航时是否使用 replace。 */
  replace?: boolean
  /** 是否禁用。 */
  disabled?: boolean
}
