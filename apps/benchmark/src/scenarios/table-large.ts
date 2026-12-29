// E03 专项场景：Table 大数据（1000 / 5000 / 10000 行渲染与排序）。
// 渲染与 1000/5000 行排序使用 5 列；10000 行排序改用 3 列（c2 升序）：
// 5 列 × 10000 行排序重建 50000 个单元格，样本内/跨运行波动达 1.39–8.07s（GC/DOM 重建抖动），
// 3 列保留 10000 行排序覆盖并将归一化 best-of-3 中位数稳定在约 216–236（见报告 §6.7/§6.8）。
// 10 列 × 10000 行排序实测中位数 14.5s（p95 38.3s），属组件排序重建性能问题（PERF-02 立案，不改组件源码）。
// 计时口径：渲染为 mount + nextTick；排序为点击表头排序按钮 + nextTick（挂载不计入）。
import { createVaporApp, nextTick } from 'vue'
import { FitTable } from '../../../../packages/ui/src/table/index'
import type { FitTableRow } from '../../../../packages/ui/src/table/types'
import { assertCondition, assertCount, assertEqual, assertSortedAscending } from './assertions'
import { makeColumns, makeRows } from './data'

const RENDER_COLUMN_COUNT = 5
const SORT_10000_COLUMN_COUNT = 3
const columns = makeColumns(RENDER_COLUMN_COUNT)
const sortColumns = makeColumns(RENDER_COLUMN_COUNT, 'c3')
const sort10000Columns = makeColumns(SORT_10000_COLUMN_COUNT, 'c2')
const rowCache = new Map<number, FitTableRow[]>()

function rowsFor(rowCount: number): FitTableRow[] {
  let rows = rowCache.get(rowCount)
  if (!rows) {
    rows = makeRows(rowCount, RENDER_COLUMN_COUNT)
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
    RENDER_COLUMN_COUNT,
    `Table 大数据渲染(${rowCount}) 表头列数`,
  )
  assertCount(
    host.querySelectorAll('tbody tr.fit-table__row').length,
    rowCount,
    `Table 大数据渲染(${rowCount}) 行数`,
  )
  assertCount(
    host.querySelectorAll('tbody tr.fit-table__row td').length,
    rowCount * RENDER_COLUMN_COUNT,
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
  const isLargeSort = rowCount >= 10000
  const columnCount = isLargeSort ? SORT_10000_COLUMN_COUNT : RENDER_COLUMN_COUNT
  const sortIndex = isLargeSort ? 2 : 3
  const host = document.createElement('div')
  document.body.appendChild(host)
  const app = createVaporApp(FitTable, {
    data,
    columns: isLargeSort ? sort10000Columns : sortColumns,
    rowKey: 'id',
  })
  app.mount(host)
  await nextTick()
  const trigger = host.querySelector<HTMLButtonElement>('.fit-table__sort-trigger')
  if (!trigger) throw new Error('未找到排序按钮')
  const start = performance.now()
  trigger.click()
  await nextTick()
  const elapsed = performance.now() - start
  // 负载自检：排序落定（aria-sort=ascending 且排序列非递减，首行 0 / 末行 999）
  assertCondition(
    host.querySelector('th[aria-sort="ascending"]') !== null,
    `Table 大数据排序(${rowCount}) aria-sort=ascending`,
  )
  assertCount(
    host.querySelectorAll('thead th').length,
    columnCount,
    `Table 大数据排序(${rowCount}) 表头列数`,
  )
  const rows = [...host.querySelectorAll('tbody tr.fit-table__row')]
  assertCount(rows.length, rowCount, `Table 大数据排序(${rowCount}) 行数`)
  const values = rows.map((row) =>
    Number(row.querySelectorAll('td')[sortIndex]?.textContent?.trim()),
  )
  assertSortedAscending(values, `Table 大数据排序(${rowCount}) 结果`)
  assertEqual(values[0], 0, `Table 大数据排序(${rowCount}) 首行 c${sortIndex}`)
  assertEqual(values[values.length - 1], 999, `Table 大数据排序(${rowCount}) 末行 c${sortIndex}`)
  app.unmount()
  host.remove()
  return elapsed
}
