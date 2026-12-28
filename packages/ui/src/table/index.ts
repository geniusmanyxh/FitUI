/**
 * FitTable — 数据表格（FTable 迁移）。
 * columns + data 驱动、稳定 rowKey、单列/远程排序、选择/受控选择、固定列、列宽调整、
 * 树形、虚拟滚动、行展开、列配置、合并单元格与合计行；空态消费 FitEmpty，加载态消费 FitLoading。
 */
import './style/index.css'

export { default as FitTable } from './table.vue'
export type {
  FitTableAlign,
  FitTableColumn,
  FitTableColumnResizePayload,
  FitTableEmits,
  FitTableEnhancement,
  FitTableFixed,
  FitTableExpose,
  FitTableProps,
  FitTableRow,
  FitTableSortOrder,
  FitTableSortState,
  FitTableSpan,
  FitTableTreeConfig,
} from './types'
