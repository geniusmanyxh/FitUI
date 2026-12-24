import type { ComputedRef, InjectionKey, VaporComponent } from 'vue'
import type { FitBreadcrumbItemData, FitBreadcrumbRouter } from './types'

/** FitBreadcrumb 注入上下文（provide/inject 注册，禁 VNode 插槽解析）。 */
export interface FitBreadcrumbContext {
  /** 分隔符文本。 */
  separator: ComputedRef<string>
  /** separator 插槽包装组件（无插槽时为 null，走文本分隔符）。 */
  separatorComp: VaporComponent | null
  router: ComputedRef<FitBreadcrumbRouter | undefined>
  register: (entry: symbol) => void
  unregister: (entry: symbol) => void
  indexOf: (entry: symbol) => number
  isLast: (entry: symbol) => boolean
  /** 组件模式点击上抛（data 由 item props 构造）。 */
  onItemClick: (item: FitBreadcrumbItemData, index: number) => void
}

export const BREADCRUMB_CONTEXT_KEY: InjectionKey<FitBreadcrumbContext> = Symbol('fit-breadcrumb')

/** 链接判定：href / to 字符串 / to 对象 + router 注入。 */
export function isBreadcrumbLink(
  item: Pick<FitBreadcrumbItemData, 'to' | 'href'>,
  router: FitBreadcrumbRouter | undefined,
): boolean {
  return !!item.href || typeof item.to === 'string' || (!!item.to && !!router)
}

/** href 属性：href 优先，其次 to 字符串，再次 to 对象的字符串 path；其余无 href。 */
export function breadcrumbHref(
  item: Pick<FitBreadcrumbItemData, 'to' | 'href'>,
): string | undefined {
  if (item.href) return item.href
  if (typeof item.to === 'string') return item.to
  // 对象 to 含字符串 path 时派生 href，保证原生 link 语义与键盘可达
  if (item.to && typeof item.to.path === 'string') return item.to.path
  return undefined
}
