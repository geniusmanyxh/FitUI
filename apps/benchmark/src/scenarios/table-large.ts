// E03 专项场景：Table 大数据（1000 / 5000 / 10000 行 × 5 列渲染与排序）。
// 列数取 5（行规模为本场景主变量）：10 列 × 10000 行排序实测中位数 14.5s（p95 38.3s），
// 属组件排序重建性能问题（报告 PERF-02 立案，不改组件源码）；5 列下 10000 行排序约 2.6–2.8s。
// 计时口径：渲染为 mount + nextTick；排序为点击表头排序按钮 + nextTick（挂载不计入）。
import { createVaporApp, nextTick } from 'vue'
import { FitTable } from '../../../../packages/ui/src/table/index'
import type { FitTableRow } from '../../../../packages/ui/src/table/types'
import { assertCondition, assertCount, assertEqual, assertSortedAscending } from './assertions'
import { makeColumns, makeRows } from './data'

const COLUMN_COUNT = 5
const columns = makeColumns(COLUMN_COUNT)
const sortColumns = makeColumns(COLUMN_COUNT, 'c3')
const rowCache = new Map<number, FitTableRow[]>()

function rowsFor(rowCount: number): FitTableRow[] {
  let rows = rowCache.get(rowCount)
  if (!rows) {
    rows = makeRows(rowCount, COLUMN_COUNT)
    rowCache.set(rowCount, rows)
  }
  return rows
}

export async function runTableLargeRender(rowCount: number): Promise<number> {
  const data = rowsFor(rowCount)
  const host = document.createElement('div')
  document.body.appendChild(host)
  const app = createVaporApp(FitTable, { data, columns, rowKey: 'id' })
  const start = performance.now()
  app.mount(host)
  await nextTick()
  const elapsed = performance.now() - start
  // 负载自检：表头列数、行数、单元格数与首行首列内容
  assertCount(
    host.querySelectorAll('thead th').length,
    COLUMN_COUNT,
    `Table 大数据渲染(${rowCount}) 表头列数`,
  )
  assertCount(
    host.querySelectorAll('tbody tr.fit-table__row').length,
    rowCount,
    `Table 大数据渲染(${rowCount}) 行数`,
  )
  assertCount(
    host.querySelectorAll('tbody tr.fit-table__row td').length,
    rowCount * COLUMN_COUNT,
    `Table 大数据渲染(${rowCount}) 单元格数`,
  )
  const firstCell = host.querySelector('tbody tr.fit-table__row td')?.textContent?.trim()
  assertEqual(firstCell, '0', `Table 大数据渲染(${rowCount}) 首行首列`)
  app.unmount()
  host.remove()
  return elapsed
}

export async function runTableLargeSort(rowCount: number): Promise<number> {
  const data = rowsFor(rowCount)
  const host = document.createElement('div')
  document.body.appendChild(host)
  const app = createVaporApp(FitTable, { data, columns: sortColumns, rowKey: 'id' })
  app.mount(host)
  await nextTick()
  const trigger = host.querySelector<HTMLButtonElement>('.fit-table__sort-trigger')
  if (!trigger) throw new Error('未找到排序按钮')
  const start = performance.now()
  trigger.click()
  await nextTick()
  const elapsed = performance.now() - start
  // 负载自检：排序落定（aria-sort=ascending 且 c3 列非递减，首行 0 / 末行 999）
  assertCondition(
    host.querySelector('th[aria-sort="ascending"]') !== null,
    `Table 大数据排序(${rowCount}) aria-sort=ascending`,
  )
  const rows = [...host.querySelectorAll('tbody tr.fit-table__row')]
  assertCount(rows.length, rowCount, `Table 大数据排序(${rowCount}) 行数`)
  const values = rows.map((row) => Number(row.querySelectorAll('td')[3]?.textContent?.trim()))
  assertSortedAscending(values, `Table 大数据排序(${rowCount}) 结果`)
  assertEqual(values[0], 0, `Table 大数据排序(${rowCount}) 首行 c3`)
  assertEqual(values[values.length - 1], 999, `Table 大数据排序(${rowCount}) 末行 c3`)
  app.unmount()
  host.remove()
  return elapsed
}
