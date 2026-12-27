// E03 专项场景：Table 批量操作（多选 100 行 / 全选 200 行 / 刷新保持选中 / 跨页状态）。
// 计时口径：真实点击复选框或替换数据数组后 await nextTick；挂载与初始状态准备不计入。
import { createVaporApp, nextTick } from 'vue'
import TableBatchView from '../components/table-batch-view.vue'
import { assertCondition, assertCount, assertEqual } from './assertions'
import {
  BATCH_PAGE_SIZE,
  batchPages,
  batchRows,
  batchSelectedCount,
  batchSelectedIds,
  resetBatchState,
} from './table-batch-state'

function rowCheckboxes(host: HTMLElement): HTMLElement[] {
  return [...host.querySelectorAll<HTMLElement>('tbody .fit-checkbox')]
}

function headerCheckbox(host: HTMLElement): HTMLElement {
  const box = host.querySelector<HTMLElement>('thead .fit-checkbox')
  if (!box) throw new Error('未找到表头全选复选框')
  return box
}

function checkedRowCount(host: HTMLElement): number {
  return host.querySelectorAll('tbody .fit-checkbox.is-checked').length
}

async function mountBatchView(): Promise<{
  host: HTMLElement
  app: ReturnType<typeof createVaporApp>
}> {
  resetBatchState()
  const host = document.createElement('div')
  document.body.appendChild(host)
  const app = createVaporApp(TableBatchView)
  app.mount(host)
  await nextTick()
  return { host, app }
}

export async function runTableBatchSelect(): Promise<number> {
  const { host, app } = await mountBatchView()
  const boxes = rowCheckboxes(host)
  assertCount(boxes.length, BATCH_PAGE_SIZE, 'Table 批量多选 行复选框数')
  const start = performance.now()
  for (let i = 0; i < 100; i++) {
    boxes[i]?.click()
    await nextTick()
  }
  const elapsed = performance.now() - start
  assertEqual(batchSelectedCount.value, 100, 'Table 批量多选 选中数')
  assertEqual(batchSelectedIds.value[0], 1, 'Table 批量多选 首个选中行')
  assertEqual(batchSelectedIds.value[99], 100, 'Table 批量多选 末个选中行')
  assertCount(checkedRowCount(host), 100, 'Table 批量多选 勾选态行数')
  app.unmount()
  host.remove()
  return elapsed
}

export async function runTableBatchSelectAll(): Promise<number> {
  const { host, app } = await mountBatchView()
  const header = headerCheckbox(host)
  const start = performance.now()
  header.click()
  await nextTick()
  const elapsed = performance.now() - start
  assertEqual(batchSelectedCount.value, BATCH_PAGE_SIZE, 'Table 批量全选 选中数')
  assertCount(checkedRowCount(host), BATCH_PAGE_SIZE, 'Table 批量全选 勾选态行数')
  assertCondition(header.classList.contains('is-checked'), 'Table 批量全选 表头复选框选中态')
  app.unmount()
  host.remove()
  return elapsed
}

export async function runTableBatchRefresh(): Promise<number> {
  const { host, app } = await mountBatchView()
  const boxes = rowCheckboxes(host)
  for (let i = 0; i < 50; i++) {
    boxes[i]?.click()
    await nextTick()
  }
  assertEqual(batchSelectedCount.value, 50, 'Table 批量刷新 准备选中数')
  const refreshed = (batchPages[0] as typeof batchRows.value).map((row) => ({
    ...row,
    c0: Number(row.c0) + 1000,
  }))
  const start = performance.now()
  batchRows.value = refreshed
  await nextTick()
  const elapsed = performance.now() - start
  const firstRow = host.querySelector('tbody tr.fit-table__row')
  const firstDataCell = firstRow?.querySelectorAll('td')[1]?.textContent?.trim()
  assertEqual(firstDataCell, '1000', 'Table 批量刷新 首行更新值')
  assertCount(
    host.querySelectorAll('tbody tr.fit-table__row').length,
    BATCH_PAGE_SIZE,
    'Table 批量刷新 行数',
  )
  assertCount(checkedRowCount(host), 50, 'Table 批量刷新 选中态保留')
  assertEqual(batchSelectedCount.value, 50, 'Table 批量刷新 选中数保留')
  app.unmount()
  host.remove()
  return elapsed
}

export async function runTableBatchCrossPage(): Promise<number> {
  const { host, app } = await mountBatchView()
  const header = headerCheckbox(host)
  const start = performance.now()
  header.click()
  await nextTick()
  batchRows.value = batchPages[1] as typeof batchRows.value
  await nextTick()
  headerCheckbox(host).click()
  await nextTick()
  batchRows.value = batchPages[0] as typeof batchRows.value
  await nextTick()
  const elapsed = performance.now() - start
  assertEqual(batchSelectedCount.value, BATCH_PAGE_SIZE * 2, 'Table 批量跨页 总选中数')
  assertCount(checkedRowCount(host), BATCH_PAGE_SIZE, 'Table 批量跨页 返回首页勾选态')
  assertCondition(
    headerCheckbox(host).classList.contains('is-checked'),
    'Table 批量跨页 返回首页表头选中态',
  )
  assertCount(
    host.querySelectorAll('tbody tr.fit-table__row').length,
    BATCH_PAGE_SIZE,
    'Table 批量跨页 首页行数',
  )
  app.unmount()
  host.remove()
  return elapsed
}
