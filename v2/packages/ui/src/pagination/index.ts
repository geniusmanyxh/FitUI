/**
 * FitPagination — 分页（FPagination 迁移）。
 * nav 语义 + 滑窗页码 + sizes/jumper，layout 按数组顺序渲染；
 * 页码与每页条数经 v-model:currentPage / v-model:pageSize 受控。
 */
import './style/index.css'

export { default as FitPagination } from './pagination.vue'
export type {
  FitPaginationEmits,
  FitPaginationExpose,
  FitPaginationLayoutItem,
  FitPaginationProps,
} from './types'
