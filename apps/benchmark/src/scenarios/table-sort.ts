// 场景：Table 排序 1000 行（计划 13.7）。
// 计时口径：点击表头排序按钮 → nextTick 完成（挂载不计入；每次全新挂载保证初始序一致）。
import { createVaporApp, nextTick } from 'vue'
import { FitTable } from '../../../../packages/ui/src/table/index'
import { makeColumns, makeRows } from './data'

const columns = makeColumns(10, 'c3')
const data = makeRows(1000, 10)

export async function runTableSort(): Promise<number> {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const app = createVaporApp(FitTable, { data, columns, rowKey: 'id' })
  app.mount(host)
  await nextTick()
  const trigger = host.querySelector<HTMLButtonElement>('.fit-table__sort-trigger')
  if (!trigger) throw new Error('未找到排序按钮')
  const start = performance.now()
  trigger.click()
  await nextTick()
  const elapsed = performance.now() - start
  app.unmount()
  host.remove()
  return elapsed
}
