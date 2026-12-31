import { expect, test } from '../../../internal/testing/src/playwright/index'

// C12 FitTable 企业级能力 e2e：远程排序、受控选择、固定列、列宽调整、
// 树形数据、虚拟滚动、行展开、列配置（playground 独立演示页）。

test('Table：remoteSort 仅通知业务、sort-change 取消传 null 且 sort 保持旧契约', async ({
  page,
}) => {
  // 模拟服务端延迟 300ms：WebKit 慢渲染下真实时间断言可能在响应返回后才执行。
  // 用 Playwright Clock 冻结时间：点击后先验证 loading 与旧顺序，再推进 300ms 验证响应结果。
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') })
  await page.goto('/demo/core/table/remote-sort?theme=light')
  const table = page.getByTestId('table-remote-sort')
  const state = page.getByTestId('table-remote-sort-state')
  const th = table.locator('th[aria-sort]')
  const trigger = table.locator('.fit-table__sort-trigger')
  const firstRow = table.locator('tbody tr.fit-table__row').first()

  await expect(state).toHaveText('排序：未排序 · sort ×0 · 请求 ×0')
  await expect(firstRow).toContainText('星河科技')
  await page.clock.pauseAt(new Date('2026-01-01T01:00:00Z'))

  // 升序：进入 loading，组件不本地重排（等待服务端返回前仍为原顺序）
  await trigger.click()
  await expect(th).toHaveAttribute('aria-sort', 'ascending')
  await expect(table.locator('.fit-loading--cover')).toBeVisible()
  await expect(firstRow).toContainText('星河科技')
  await expect(state).toHaveText('排序：amount ascending · sort ×1 · 请求 ×1')
  await page.clock.runFor(300)
  await expect(firstRow).toContainText('青禾贸易')

  // 降序
  await trigger.click()
  await expect(th).toHaveAttribute('aria-sort', 'descending')
  await expect(state).toHaveText('排序：amount descending · sort ×2 · 请求 ×2')
  await page.clock.runFor(300)
  await expect(firstRow).toContainText('远山制造')

  // 取消：sort-change(null) 恢复初始数据，sort 事件不发出
  await trigger.click()
  await expect(th).toHaveAttribute('aria-sort', 'none')
  await expect(state).toHaveText('排序：未排序 · sort ×2 · 请求 ×3')
  await expect(firstRow).toContainText('星河科技')
})

test('Table：受控 selectedRowKeys 跨页保持与外部更新', async ({ page }) => {
  await page.goto('/demo/core/table/controlled-selection?theme=light')
  const table = page.getByTestId('table-controlled-selection')
  const state = page.getByTestId('table-controlled-selection-state')
  const rows = table.locator('tbody tr.fit-table__row')

  await expect(state).toHaveText('keys：1 · selection-change ×0')
  await expect(rows.nth(0).locator('input[type="checkbox"]')).toBeChecked()
  await expect(rows.nth(1).locator('input[type="checkbox"]')).not.toBeChecked()

  // 当前页勾选第 2 行 → v-model 更新
  await rows.nth(1).locator('.fit-checkbox').click()
  await expect(state).toHaveText('keys：1,2 · selection-change ×1')

  // 切到第 2 页：第 1 页选中键保持，勾选第 4 行
  await page.getByTestId('controlled-page-2').click()
  await expect(rows.first()).toContainText('苏晴')
  await rows.nth(0).locator('.fit-checkbox').click()
  await expect(state).toHaveText('keys：1,2,4 · selection-change ×2')

  // 回到第 1 页：第 1、2 行恢复勾选
  await page.getByTestId('controlled-page-1').click()
  await expect(rows.nth(0).locator('input[type="checkbox"]')).toBeChecked()
  await expect(rows.nth(1).locator('input[type="checkbox"]')).toBeChecked()

  // 外部更新受控键集合：跨页键 1、4
  await page.getByTestId('controlled-select-cross').click()
  await expect(state).toHaveText('keys：1,4 · selection-change ×2')
  await expect(rows.nth(0).locator('input[type="checkbox"]')).toBeChecked()
  await expect(rows.nth(1).locator('input[type="checkbox"]')).not.toBeChecked()
  await page.getByTestId('controlled-page-2').click()
  await expect(rows.nth(0).locator('input[type="checkbox"]')).toBeChecked()

  // 清空
  await page.getByTestId('controlled-clear').click()
  await expect(state).toHaveText('keys：无 · selection-change ×2')
  await expect(rows.nth(0).locator('input[type="checkbox"]')).not.toBeChecked()
})

test('Table：固定列 sticky 偏移、边缘阴影与横向滚动对齐', async ({ page }) => {
  await page.goto('/demo/core/table/fixed-columns?theme=light')
  const table = page.getByTestId('table-fixed-columns')
  const state = page.getByTestId('table-fixed-columns-state')
  const rows = table.locator('tbody tr.fit-table__row')

  const metrics = await table.evaluate((el) => ({
    scrollWidth: el.scrollWidth,
    clientWidth: el.clientWidth,
  }))
  expect(metrics.scrollWidth).toBeGreaterThan(metrics.clientWidth)

  await expect(table.locator('thead th.is-fixed-left')).toHaveCount(3)
  await expect(table.locator('thead th.is-fixed-right')).toHaveCount(1)
  await expect(table.locator('thead th.is-fixed-left-edge')).toHaveCount(1)
  await expect(table.locator('thead th.is-fixed-right-edge')).toHaveCount(1)
  await expect(table.locator('tbody tr').first().locator('td.is-fixed-left')).toHaveCount(3)
  await expect(table.locator('tbody tr').first().locator('td.is-fixed-right')).toHaveCount(1)

  const sticky = await table
    .locator('tbody tr')
    .first()
    .locator('td.is-fixed-left')
    .first()
    .evaluate((el) => getComputedStyle(el).position)
  expect(sticky).toBe('sticky')

  // 表头与表体固定列左缘对齐
  const headerBox = await table.locator('thead th.is-fixed-left').first().boundingBox()
  const cellBox = await rows.first().locator('td.is-fixed-left').first().boundingBox()
  expect(headerBox).not.toBeNull()
  expect(cellBox).not.toBeNull()
  expect(Math.abs(headerBox!.x - cellBox!.x)).toBeLessThan(1)

  // 横向滚动到最右：左固定列贴左、右固定列贴右
  await table.evaluate((el) => {
    el.scrollLeft = el.scrollWidth
  })
  const rootBox = await table.boundingBox()
  const leftBox = await rows.first().locator('td.is-fixed-left').first().boundingBox()
  const rightBox = await rows.first().locator('td.is-fixed-right').first().boundingBox()
  expect(rootBox).not.toBeNull()
  expect(leftBox).not.toBeNull()
  expect(rightBox).not.toBeNull()
  expect(Math.abs(leftBox!.x - rootBox!.x)).toBeLessThan(2)
  expect(Math.abs(rightBox!.x + rightBox!.width - (rootBox!.x + rootBox!.width))).toBeLessThan(2)

  // 固定列中的选择列可正常勾选
  await rows.first().locator('.fit-checkbox').click()
  await expect(state).toHaveText('已选：陈立')
})

test('Table：列宽调整拖动、键盘、minWidth 钳制与 column-resize 事件', async ({ page }) => {
  await page.goto('/demo/core/table/column-resize?theme=light')
  const table = page.getByTestId('table-column-resize')
  const state = page.getByTestId('table-column-resize-state')
  const handle = table.getByRole('separator', { name: '调整姓名列宽' })
  const nameHeader = table.locator('thead th').nth(1)

  const initialWidth = Number(await handle.getAttribute('aria-valuenow'))
  expect(initialWidth).toBeGreaterThanOrEqual(100)
  await expect(handle).toHaveAttribute('aria-valuemin', '100')
  await expect(state).toHaveText('最近调整：无 · 事件 ×0')

  // 指针拖动 +40px（从实测列宽起算）
  const box = await handle.boundingBox()
  expect(box).not.toBeNull()
  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2)
  await page.mouse.down()
  await page.mouse.move(box!.x + box!.width / 2 + 40, box!.y + box!.height / 2)
  await page.mouse.up()
  const draggedWidth = initialWidth + 40
  await expect(handle).toHaveAttribute('aria-valuenow', String(draggedWidth))
  await expect(state).toHaveText(`最近调整：name → ${draggedWidth}px · 事件 ×1`)
  await expect(nameHeader).toHaveAttribute('style', new RegExp(`min-width:\\s*${draggedWidth}px`))

  // 键盘 ArrowLeft -10px
  await handle.focus()
  await page.keyboard.press('ArrowLeft')
  const keyWidth = draggedWidth - 10
  await expect(handle).toHaveAttribute('aria-valuenow', String(keyWidth))
  await expect(state).toHaveText(`最近调整：name → ${keyWidth}px · 事件 ×2`)

  // 连续 ArrowLeft 钳制到 minWidth=100
  const stepsToMin = Math.ceil((keyWidth - 100) / 10)
  for (let i = 0; i < stepsToMin + 2; i++) await page.keyboard.press('ArrowLeft')
  await expect(handle).toHaveAttribute('aria-valuenow', '100')
  await expect(state).toHaveText(`最近调整：name → 100px · 事件 ×${2 + stepsToMin}`)
})

test('Table：树形展开/收起、缩进、懒加载加载态与可见行选择', async ({ page }) => {
  await page.goto('/demo/core/table/tree?theme=light')
  const table = page.getByTestId('table-tree')
  const state = page.getByTestId('table-tree-state')
  const rows = table.locator('tbody tr.fit-table__row')
  const firstToggle = rows.first().locator('.fit-table__tree-toggle')

  await expect(rows).toHaveCount(3)
  await expect(state).toHaveText('展开键：无 · expand-change ×0 · 已选：无')

  // 展开静态子节点：3 → 5 行，子节点缩进 depth=1
  await firstToggle.click()
  await expect(rows).toHaveCount(5)
  await expect(rows.nth(1)).toContainText('前端组')
  await expect(rows.nth(1).locator('.fit-table__tree-cell')).toHaveAttribute(
    'style',
    /--_fit-table-tree-depth:\s*1/,
  )
  await expect(state).toHaveText('展开键：1 · expand-change ×1 · 已选：无')

  // 可见子行可勾选
  await rows.nth(1).locator('.fit-checkbox').click()
  await expect(state).toHaveText('展开键：1 · expand-change ×1 · 已选：前端组')

  // 懒加载：加载态 aria-busy + spinner，完成后出现子节点
  const lazyRow = table.locator('tbody tr.fit-table__row', { hasText: '市场中心' })
  const lazyToggle = lazyRow.locator('.fit-table__tree-toggle')
  await lazyToggle.click()
  await expect(lazyToggle).toHaveAttribute('aria-busy', 'true')
  await expect(lazyRow.locator('.fit-table__tree-spinner')).toBeVisible()
  await expect(table.locator('tbody tr.fit-table__row', { hasText: '市场中心一组' })).toBeVisible()
  await expect(rows).toHaveCount(7)
  await expect(state).toHaveText('展开键：1,2 · expand-change ×2 · 已选：前端组')

  // 收起父节点隐藏子节点，保留懒加载节点展开键
  await firstToggle.click()
  await expect(rows).toHaveCount(5)
  await expect(table.locator('tbody tr.fit-table__row', { hasText: '前端组' })).toHaveCount(0)
  await expect(state).toHaveText('展开键：2 · expand-change ×3 · 已选：前端组')
})

test('Table：虚拟滚动仅渲染可视区、键盘滚动、选择/排序/固定列正确', async ({ page }) => {
  await page.goto('/demo/core/table/virtual?theme=light')
  const table = page.getByTestId('table-virtual')
  const state = page.getByTestId('table-virtual-state')
  const inner = table.locator('table.fit-table__table')
  const rows = table.locator('tbody tr.fit-table__row')

  await expect(inner).toHaveAttribute('aria-rowcount', '1001')
  await expect(rows.first()).toContainText('用户 1')
  const initialCount = await rows.count()
  expect(initialCount).toBeGreaterThan(0)
  expect(initialCount).toBeLessThan(100)
  await expect(rows.first()).toHaveAttribute('aria-rowindex', '2')

  // 滚动到 4000px：仅渲染可视区附近行，顶部 spacer 撑起高度
  await table.evaluate((el) => {
    el.scrollTop = 4000
    el.dispatchEvent(new Event('scroll'))
  })
  await expect(rows.first()).toContainText('用户 96')
  const topSpacerHeight = await table
    .locator('tbody tr.fit-table__spacer-row')
    .first()
    .locator('td')
    .evaluate((el) => el.getBoundingClientRect().height)
  expect(topSpacerHeight).toBeGreaterThan(0)

  // 键盘 End / Home
  await table.focus()
  await page.keyboard.press('End')
  await expect(rows.last()).toContainText('用户 1000')
  await page.keyboard.press('Home')
  await expect(rows.first()).toContainText('用户 1')

  // 选择
  await rows.first().locator('.fit-checkbox').click()
  await expect(state).toHaveText('共 1000 行 · 固定行高 40px · 已选：用户 1')

  // 排序：asc → desc（score 最大 99 在用户 28）
  const scoreTrigger = table.locator('th[aria-sort] .fit-table__sort-trigger')
  await scoreTrigger.click()
  await expect(table.locator('th[aria-sort]')).toHaveAttribute('aria-sort', 'ascending')
  await expect(rows.first()).toContainText('用户 1')
  await scoreTrigger.click()
  await expect(table.locator('th[aria-sort]')).toHaveAttribute('aria-sort', 'descending')
  await expect(rows.first()).toContainText('用户 28')

  // 固定列：横向滚动后左固定列贴左
  await table.evaluate((el) => {
    el.scrollLeft = el.scrollWidth
  })
  const rootBox = await table.boundingBox()
  const leftBox = await rows.first().locator('td.is-fixed-left').first().boundingBox()
  expect(rootBox).not.toBeNull()
  expect(leftBox).not.toBeNull()
  expect(Math.abs(leftBox!.x - rootBox!.x)).toBeLessThan(2)
})

test('Table：行展开 #expand 插槽、rowExpandable 禁用与受控展开键', async ({ page }) => {
  await page.goto('/demo/core/table/expand?theme=light')
  const table = page.getByTestId('table-expand')
  const state = page.getByTestId('table-expand-state')
  const rows = table.locator('tbody tr.fit-table__row')
  const triggers = table.locator('.fit-table__expand-trigger')

  await expect(rows).toHaveCount(4)
  await expect(table.locator('.fit-table__expand-row')).toHaveCount(0)
  await expect(state).toHaveText('展开键：无 · expand-change ×0 · 最近：无')

  // 展开第 1 行：详情行跨全部 5 列
  await triggers.nth(0).click()
  await expect(triggers.nth(0)).toHaveAttribute('aria-expanded', 'true')
  const detailRow = table.locator('.fit-table__expand-row')
  await expect(detailRow).toHaveCount(1)
  await expect(detailRow.locator('td')).toHaveAttribute('colspan', '5')
  await expect(page.getByTestId('table-expand-detail')).toContainText('星河科技')
  await expect(state).toHaveText('展开键：1 · expand-change ×1 · 最近：1:展开')

  // 收起
  await triggers.nth(0).click()
  await expect(table.locator('.fit-table__expand-row')).toHaveCount(0)
  await expect(triggers.nth(0)).toHaveAttribute('aria-expanded', 'false')
  await expect(state).toHaveText('展开键：无 · expand-change ×2 · 最近：1:收起')

  // rowExpandable=false 的行禁用
  await expect(triggers.nth(3)).toBeDisabled()
  await triggers.nth(3).click({ force: true })
  await expect(table.locator('.fit-table__expand-row')).toHaveCount(0)
  await expect(state).toHaveText('展开键：无 · expand-change ×2 · 最近：1:收起')
})

test('Table：列配置显示隐藏、顺序调整与 localStorage 持久化', async ({ page }) => {
  await page.goto('/demo/core/table/column-config?theme=light')
  const table = page.getByTestId('table-column-config')
  const state = page.getByTestId('table-column-config-state')
  const headers = table.locator('thead th')

  await expect(headers).toHaveCount(4)
  await expect(headers.nth(0)).toContainText('编号')
  await expect(state).toHaveText('可见：id,name,dept,city · 顺序：id > name > dept > email > city')

  // 显示默认隐藏的邮箱列
  await page.getByTestId('column-config-toggle-email').locator('.fit-checkbox').click()
  await expect(headers).toHaveCount(5)
  await expect(headers.nth(3)).toContainText('邮箱')
  await expect(state).toHaveText(
    '可见：id,name,dept,email,city · 顺序：id > name > dept > email > city',
  )

  // 调整顺序：姓名优先
  await page.getByTestId('column-config-order-name').click()
  await expect(headers.nth(0)).toContainText('姓名')
  await expect(state).toHaveText(
    '可见：name,id,dept,email,city · 顺序：name > id > dept > email > city',
  )

  // 刷新后从 localStorage 恢复
  await page.reload()
  await expect(page.getByTestId('table-column-config')).toBeVisible()
  await expect(page.getByTestId('table-column-config').locator('thead th')).toHaveCount(5)
  await expect(page.getByTestId('table-column-config').locator('thead th').nth(0)).toContainText(
    '姓名',
  )
  await expect(page.getByTestId('table-column-config-state')).toHaveText(
    '可见：name,id,dept,email,city · 顺序：name > id > dept > email > city',
  )

  // 重置恢复默认并清除持久化
  await page.getByTestId('column-config-reset').click()
  await expect(page.getByTestId('table-column-config-state')).toHaveText(
    '可见：id,name,dept,city · 顺序：id > name > dept > email > city',
  )
  await page.reload()
  await expect(page.getByTestId('table-column-config').locator('thead th')).toHaveCount(4)
  await expect(page.getByTestId('table-column-config-state')).toHaveText(
    '可见：id,name,dept,city · 顺序：id > name > dept > email > city',
  )
})
