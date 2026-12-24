/**
 * FitBreadcrumb / FitBreadcrumbItem — 面包屑。
 * 数据驱动（items + item 作用域插槽）与组件 provide/inject 注册双模式；
 * separator prop/插槽、to/href 链接、可选 router 注入（禁全局 Router 访问）。
 */
import './style/index.css'

export { default as FitBreadcrumb } from './breadcrumb.vue'
export { default as FitBreadcrumbItem } from './breadcrumb-item.vue'
export type {
  FitBreadcrumbItemData,
  FitBreadcrumbItemProps,
  FitBreadcrumbProps,
  FitBreadcrumbRouter,
} from './types'
