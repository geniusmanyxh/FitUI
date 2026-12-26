/**
 * FitTabs / FitTabPane — 标签页。
 * 数据驱动（tabs + 具名插槽）与 FitTabPane provide/inject 注册双模式；
 * line/card 两型、键盘循环切换、lazy 渲染与 beforeLeave 守卫。
 */
import './style/index.css'

export { default as FitTabs } from './tabs.vue'
export { default as FitTabPane } from './tab-pane.vue'
export type { FitTabItem, FitTabName, FitTabPaneProps, FitTabsProps, FitTabsType } from './types'
