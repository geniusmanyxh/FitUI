import { fileURLToPath } from 'node:url'
import { expect, test } from '../../../internal/testing/src/playwright/index'

// 场景 8（计划 13.4）：Table 排序/选择/分页 —— 跨组件受控组合：
// 外部排序对全量数据排序后切片（跨页一致）、选择经 row-key 跨页保留、
// sizes 切换重算切片且页码保持。Table 内部排序仅作用当前页，此处验证外部受控排序的跨页语义。
const fixtureFile = fileURLToPath(new URL('../fixtures/integration/host.html', import.meta.url))
const hostUrl = `/@fs/${fixtureFile.replace(/\\/g, '/')}`

test('Table+Pagination 受控组合：跨页排序、跨页选择保留、sizes 重算切片', async ({ page }) => {
  await page.goto(`${hostUrl}?scene=table-pagination&theme=light`)
  const table = page.getByTestId('ig-tp-table')
  const nav = page.getByTestId('ig-tp-pagination')
  const rows = table.locator('tbody tr')
  const selection = page.getByTestId('ig-tp-selection')
  const state = page.getByTestId('ig-tp-state')
  const valueTh = table.locator('th').filter({ hasText: '数值' })
  const sortTrigger = valueTh.locator('.fit-table__sort-trigger')

  // 初始：第 1 页 5 行、未排序
  await expect(rows).toHaveCount(5)
  await expect(rows.first()).toContainText('记录 1')
  await expect(valueTh).toHaveAttribute('aria-sort', 'none')
  await expect(state).toHaveText('第 1 页 / 每页 5 条 / 未排序')

  // 排序：升序 → 降序；降序后第 1 页应为全量最大的记录 23（外部排序跨页生效）
  await sortTrigger.click()
  await expect(valueTh).toHaveAttribute('aria-sort', 'ascending')
  await sortTrigger.click()
  await expect(valueTh).toHaveAttribute('aria-sort', 'descending')
  await expect(rows.first()).toContainText('记录 23')
  await expect(state).toHaveText('第 1 页 / 每页 5 条 / descending')

  // 选择第 1 页前两行（记录 23、记录 22）：点击 .fit-checkbox 标签容器（原生 input 被视觉覆盖）
  await rows.nth(0).locator('.fit-checkbox').click()
  await rows.nth(1).locator('.fit-checkbox').click()
  await expect(selection).toHaveText('已选：记录 23、记录 22')

  // 翻到第 2 页：降序切片为记录 18..14，选择经 row-key 保留
  await nav.getByRole('button', { name: '下一页' }).click()
  await expect(rows.first()).toContainText('记录 18')
  await expect(selection).toHaveText('已选：记录 23、记录 22')
  // 第 2 页再选一行（记录 18）：选择累积为 3
  await rows.nth(0).locator('.fit-checkbox').click()
  await expect(selection).toHaveText('已选：记录 23、记录 22、记录 18')

  // 回到第 1 页：记录 23、22 的勾选状态保留
  await nav.getByRole('button', { name: '上一页' }).click()
  await expect(rows.first()).toContainText('记录 23')
  await expect(rows.locator('input[type="checkbox"]:checked')).toHaveCount(2)

  // sizes 切到 10：页码保持第 1 页，切片重算为 10 行（记录 23..14），选择仍为 3
  await nav.locator('select').selectOption('10')
  await expect(rows).toHaveCount(10)
  await expect(rows.first()).toContainText('记录 23')
  await expect(state).toHaveText('第 1 页 / 每页 10 条 / descending')
  await expect(selection).toHaveText('已选：记录 23、记录 22、记录 18')
})

test('Table+Pagination 跨页全选：当前页全选合并、取消全选保留其他页选择', async ({ page }) => {
  await page.goto(`${hostUrl}?scene=table-pagination&theme=light`)
  const table = page.getByTestId('ig-tp-table')
  const nav = page.getByTestId('ig-tp-pagination')
  const rows = table.locator('tbody tr')
  const selection = page.getByTestId('ig-tp-selection')
  const headerBox = table.locator('thead .fit-checkbox')
  const headerInput = table.locator('thead input[type="checkbox"]')

  await expect(rows).toHaveCount(5)
  // 第 1 页全选：记录 1..5
  await headerBox.click()
  await expect(selection).toHaveText('已选：记录 1、记录 2、记录 3、记录 4、记录 5')
  await expect(rows.locator('input[type="checkbox"]:checked')).toHaveCount(5)
  await expect(headerInput).toBeChecked()

  // 第 2 页：当前页未选中；全选合并第 2 页（记录 6..10），保留第 1 页
  await nav.getByRole('button', { name: '下一页' }).click()
  await expect(rows.first()).toContainText('记录 6')
  await expect(headerInput).not.toBeChecked()
  await expect(rows.locator('input[type="checkbox"]:checked')).toHaveCount(0)
  await headerBox.click()
  await expect(selection).toHaveText(
    '已选：记录 1、记录 2、记录 3、记录 4、记录 5、记录 6、记录 7、记录 8、记录 9、记录 10',
  )
  await expect(rows.locator('input[type="checkbox"]:checked')).toHaveCount(5)

  // 回到第 1 页：全选态保持；取消全选仅移除第 1 页，保留第 2 页已选记录
  await nav.getByRole('button', { name: '上一页' }).click()
  await expect(rows.first()).toContainText('记录 1')
  await expect(rows.locator('input[type="checkbox"]:checked')).toHaveCount(5)
  await expect(headerInput).toBeChecked()
  await headerBox.click()
  await expect(selection).toHaveText('已选：记录 6、记录 7、记录 8、记录 9、记录 10')
  await expect(rows.locator('input[type="checkbox"]:checked')).toHaveCount(0)
  await expect(headerInput).not.toBeChecked()

  // 第 2 页仍保持选中
  await nav.getByRole('button', { name: '下一页' }).click()
  await expect(rows.locator('input[type="checkbox"]:checked')).toHaveCount(5)
  await expect(headerInput).toBeChecked()
})

test('Table+Pagination 排序后选择：选中态随行移动保持，取消排序保持静默', async ({ page }) => {
  await page.goto(`${hostUrl}?scene=table-pagination&theme=light`)
  const table = page.getByTestId('ig-tp-table')
  const nav = page.getByTestId('ig-tp-pagination')
  const rows = table.locator('tbody tr')
  const selection = page.getByTestId('ig-tp-selection')
  const state = page.getByTestId('ig-tp-state')
  const valueTh = table.locator('th').filter({ hasText: '数值' })
  const sortTrigger = valueTh.locator('.fit-table__sort-trigger')

  // 升序 → 降序：外部排序跨页生效，第 1 页为记录 23..19
  await sortTrigger.click()
  await expect(valueTh).toHaveAttribute('aria-sort', 'ascending')
  await sortTrigger.click()
  await expect(valueTh).toHaveAttribute('aria-sort', 'descending')
  await expect(rows.first()).toContainText('记录 23')
  await expect(state).toHaveText('第 1 页 / 每页 5 条 / descending')

  // 选择降序第 1 页首行（记录 23）
  await rows.nth(0).locator('.fit-checkbox').click()
  await expect(selection).toHaveText('已选：记录 23')

  // 第三次点击取消排序：不 emit sort（外部排序态保持 descending），选中态保持
  await sortTrigger.click()
  await expect(valueTh).toHaveAttribute('aria-sort', 'none')
  await expect(state).toHaveText('第 1 页 / 每页 5 条 / descending')
  await expect(rows.first()).toContainText('记录 23')
  await expect(rows.nth(0).locator('input[type="checkbox"]')).toBeChecked()
  await expect(selection).toHaveText('已选：记录 23')

  // 第四次点击重新升序：记录 23 移到第 5 页，选择跨页保留
  await sortTrigger.click()
  await expect(valueTh).toHaveAttribute('aria-sort', 'ascending')
  await expect(state).toHaveText('第 1 页 / 每页 5 条 / ascending')
  await expect(rows.first()).toContainText('记录 1')
  await expect(rows.locator('input[type="checkbox"]:checked')).toHaveCount(0)
  await expect(selection).toHaveText('已选：记录 23')

  // 第 5 页：记录 23 勾选态保留；再选记录 21 累积跨页选择
  await nav.getByRole('button', { name: '第 5 页' }).click()
  await expect(rows.nth(2)).toContainText('记录 23')
  await expect(rows.nth(2).locator('input[type="checkbox"]')).toBeChecked()
  await rows.nth(0).locator('.fit-checkbox').click()
  await expect(selection).toHaveText('已选：记录 23、记录 21')
})
