import type { ComputedRef, InjectionKey } from 'vue'
import type { FitTabName } from './types'

/** FitTabPane 注册条目（provide/inject 注册，禁 VNode 插槽解析）。 */
export interface FitTabPaneEntry {
  name: ComputedRef<FitTabName>
  label: ComputedRef<string>
  disabled: ComputedRef<boolean>
  closable: ComputedRef<boolean | undefined>
  lazy: ComputedRef<boolean>
}

/** FitTabs 注入上下文。 */
export interface FitTabsContext {
  /** 实例唯一 id 前缀（tab/tabpanel aria 关联）。 */
  uid: string
  /** 当前激活标签名。 */
  activeName: ComputedRef<FitTabName | undefined>
  registerPane: (pane: FitTabPaneEntry) => void
  unregisterPane: (pane: FitTabPaneEntry) => void
}

export const TABS_CONTEXT_KEY: InjectionKey<FitTabsContext> = Symbol('fit-tabs')

// 模块级计数器：为每个 FitTabs 实例生成稳定唯一 id（禁实例 UID）
let tabsSeed = 0

/** 生成模块内唯一的 Tabs 实例 id。 */
export function nextTabsId(): string {
  return `fit-tabs-${++tabsSeed}`
}
