// E03 专项场景：Table 批量操作共享状态（多选 / 全选 / 刷新 / 跨页）。
// 两页各 200 行（id 1..400），跨页选中按稳定行键保留。
import { ref } from 'vue'
import type { FitTableColumn, FitTableRow } from '../../../../packages/ui/src/table/types'
import { makeColumns, makeRows } from './data'

export const BATCH_PAGE_SIZE = 200
export const BATCH_PAGE_COUNT = 2
export const batchColumns: FitTableColumn[] = [
  { key: 'selection', label: '', type: 'selection', width: 48 },
  ...makeColumns(5),
]

const allRows = makeRows(BATCH_PAGE_SIZE * BATCH_PAGE_COUNT, 5)
export const batchPages: FitTableRow[][] = [
  allRows.slice(0, BATCH_PAGE_SIZE),
  allRows.slice(BATCH_PAGE_SIZE, BATCH_PAGE_SIZE * BATCH_PAGE_COUNT),
]
export const batchRows = ref<FitTableRow[]>(batchPages[0] as FitTableRow[])
export const batchSelectedCount = ref(0)
export const batchSelectedIds = ref<number[]>([])

export function onBatchSelectionChange(selection: FitTableRow[]): void {
  batchSelectedCount.value = selection.length
  batchSelectedIds.value = selection.map((row) => Number(row.id))
}

export function resetBatchState(): void {
  batchRows.value = batchPages[0] as FitTableRow[]
  batchSelectedCount.value = 0
  batchSelectedIds.value = []
}
