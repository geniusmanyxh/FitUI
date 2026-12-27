import type { FitSize } from '@fit-internal/theme'

/** layout 组合项（新版按数组顺序渲染，旧版仅控制显隐）。 */
export type FitPaginationLayoutItem = 'prev' | 'pager' | 'next' | 'jumper' | 'sizes' | 'total'

/** FitPagination 属性（页码/每页条数经 v-model:currentPage / v-model:pageSize 受控）。 */
export interface FitPaginationProps {
  /** 总条数。 */
  total?: number
  /** 总页数（显式提供时优先于 total/pageSize 推算；旧版忽略此值，新版生效）。 */
  pageCount?: number
  /** 页码按钮数量（滑窗折叠，无省略号，旧版契约），默认 7。 */
  pagerCount?: number
  /** 每页条数选项，默认 [10, 20, 30, 50, 100]。 */
  pageSizeOptions?: number[]
  /** 布局组合，默认 ['prev', 'pager', 'next', 'jumper', 'sizes', 'total']。 */
  layout?: FitPaginationLayoutItem[]
  /** 上一页按钮文案（prev 插槽优先），默认 '<'。 */
  prevText?: string
  /** 下一页按钮文案（next 插槽优先），默认 '>'。 */
  nextText?: string
  /** 整体禁用。 */
  disabled?: boolean
  /** 单页时隐藏。 */
  hideOnSinglePage?: boolean
  /** 尺寸档位（sm/md/lg），默认 md。 */
  size?: FitSize
  /** 页码背景模式。 */
  background?: boolean
  /** nav 无障碍名称，默认语言字典（zh-CN：「分页」/ en-US：Pagination）。 */
  ariaLabel?: string
}

/** FitPagination 事件契约（沿用旧版签名与发出顺序）。 */
export interface FitPaginationEmits {
  /** 当前页变化（prev/next/页码/jumper 均发出）。 */
  (e: 'current-change', page: number): void
  /** 上一页点击。 */
  (e: 'prev-click', page: number): void
  /** 下一页点击。 */
  (e: 'next-click', page: number): void
  /** 每页条数变化（携带变化时当前页，旧版契约：不重置页码）。 */
  (e: 'size-change', currentPage: number, pageSize: number): void
}

/** FitPagination 暴露方法。 */
export interface FitPaginationExpose {
  /** 上一页（边界/禁用时忽略）。 */
  handlePrev: () => void
  /** 下一页（边界/禁用时忽略）。 */
  handleNext: () => void
}
