// C09 Table 基准共享数据：确定性伪随机，保证排序负载稳定可复现。
import type { FitTableColumn, FitTableRow } from '../../../../packages/ui/src/table/types'

export function makeColumns(count: number, sortableKey?: string): FitTableColumn[] {
  return Array.from({ length: count }, (_, j) => ({
    key: `c${j}`,
    label: `列 ${j + 1}`,
    width: 90,
    sortable: `c${j}` === sortableKey,
  }))
}

export function makeRows(rowCount: number, colCount: number): FitTableRow[] {
  return Array.from({ length: rowCount }, (_, i) => {
    const row: FitTableRow = { id: i + 1 }
    for (let j = 0; j < colCount; j++) row[`c${j}`] = (i * 31 + j * 17) % 1000
    return row
  })
}
