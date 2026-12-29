// 场景：Table 渲染 1000 行 × 10 列（计划 13.7）。
// 计时口径：createVaporApp 之后 mount + nextTick 完成（数据构造不计入）。
import { createVaporApp, nextTick } from 'vue'
import { FitTable } from '../../../../packages/ui/src/table/index'
import { assertCount, assertEqual } from './assertions'
import { makeColumns, makeRows } from './data'

const columns = makeColumns(10)
const data = makeRows(1000, 10)

export async function runTableRender(): Promise<number> {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const app = createVaporApp(FitTable, { data, columns, rowKey: 'id' })
  const start = performance.now()
  app.mount(host)
  await nextTick()
  const elapsed = performance.now() - start
  // 负载自检：1000 行 × 10 列必须全部渲染（防止挂载失效时空转计时）
  assertCount(host.querySelectorAll('thead th').length, 10, 'Table 渲染表头列数')
  assertCount(host.querySelectorAll('tbody tr.fit-table__row').length, 1000, 'Table 渲染行数')
  assertCount(
    host.querySelectorAll('tbody tr.fit-table__row td').length,
    10000,
    'Table 渲染单元格数',
  )
  const firstCell = host.querySelector('tbody tr.fit-table__row td')?.textContent?.trim()
  assertEqual(firstCell, '0', 'Table 渲染首行首列')
  app.unmount()
  host.remove()
  return elapsed
}
