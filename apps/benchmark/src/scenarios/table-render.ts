// 场景：Table 渲染 1000 行 × 10 列（计划 13.7）。
// 计时口径：createVaporApp 之后 mount + nextTick 完成（数据构造不计入）。
import { createVaporApp, nextTick } from 'vue'
import { FitTable } from '../../../../packages/ui/src/table/index'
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
  app.unmount()
  host.remove()
  return elapsed
}
