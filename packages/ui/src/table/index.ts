/**
 * FitTable — 数据表格（FTable 迁移）。
 * columns + data 驱动、稳定 rowKey、单列排序、选择列（FitCheckbox）、
 * 合并单元格与合计行；空态消费 FitEmpty，加载态消费 FitLoading。
 */
import './style/index.css'

export { default as FitTable } from './table.vue'
export type {
  FitTableAlign,
  FitTableColumn,
  FitTableEmits,
  FitTableExpose,
  FitTableProps,
  FitTableRow,
  FitTableSortOrder,
  FitTableSortState,
  FitTableSpan,
} from './types'
