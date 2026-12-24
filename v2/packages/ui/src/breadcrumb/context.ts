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

/** href 属性：href 优先，其次 to 字符串；其余无 href。 */
export function breadcrumbHref(
  item: Pick<FitBreadcrumbItemData, 'to' | 'href'>,
): string | undefined {
  return item.href ?? (typeof item.to === 'string' ? item.to : undefined)
}
