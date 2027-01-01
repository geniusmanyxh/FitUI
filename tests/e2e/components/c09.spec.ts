import { expect, test } from '../../../internal/testing/src/playwright/index'

// C09 数据展示组件 e2e：打 playground 独立演示页（/demo/core/<组件>/<示例>）。
// 覆盖排序循环（asc→desc→取消）、选择列（单选/多选/全选半选）、Table+Pagination
// 受控组合、空态、合并单元格与合计行、jumper 钳制与键盘可达（计划 13.4 场景 8）。

test('Table：th 整格排序循环 desc→取消→asc→desc 与 aria-sort，按钮路径不双发', async ({ page }) => {
  await page.goto('/demo/core/table/advanced?theme=light')
  const table = page.getByTestId('table-advanced-sort')
  const th = table.locator('th[aria-sort]')
  const trigger = table.locator('.fit-table__sort-trigger')
  const firstRow = table.locator('tbody tr').first()
  const events = page.getByTestId('table-advanced-events')

  // defaultSort=descending：95 分赵一鸣居首
  await expect(th).toHaveAttribute('aria-sort', 'descending')
  await expect(firstRow).toContainText('赵一鸣')
  await expect(events).toHaveText('sort ×0 · header-click ×0')
  // 点击表头文字区域（非按钮，旧 T09 触发区域）：取消排序（回到源数据顺序，不 emit sort）
  await th.click({ position: { x: 8, y: 8 } })
  await expect(th).toHaveAttribute('aria-sort', 'none')
  await expect(firstRow).toContainText('陈立')
  await expect(events).toHaveText('sort ×0 · header-click ×1')
  // 第二次点击表头：升序，81 分苏晴居首
  await th.click({ position: { x: 8, y: 8 } })
  await expect(th).toHaveAttribute('aria-sort', 'ascending')
  await expect(firstRow).toContainText('苏晴')
  await expect(events).toHaveText('sort ×1 · header-click ×2')
  // 第三次点击表头：降序
  await th.click({ position: { x: 8, y: 8 } })
  await expect(th).toHaveAttribute('aria-sort', 'descending')
  await expect(firstRow).toContainText('赵一鸣')
  await expect(events).toHaveText('sort ×2 · header-click ×3')
  // 内部按钮路径（键盘/读屏可达）：单次点击仅一次 header-click，取消不 emit sort（不双发）
  await trigger.click()
  await expect(th).toHaveAttribute('aria-sort', 'none')
  await expect(events).toHaveText('sort ×2 · header-click ×4')
  await trigger.click()
  await expect(th).toHaveAttribute('aria-sort', 'ascending')
  await expect(events).toHaveText('sort ×3 · header-click ×5')
})

test('Table：多选/全选半选/不可选行与单选替换', async ({ page }) => {
  await page.goto('/demo/core/table/selection?theme=light')
  const multi = page.getByTestId('table-selection-multi')
  const state = page.getByTestId('table-selection-state')
  const headerBox = multi.locator('thead input[type="checkbox"]')

  // 单行勾选 → 表头半选（点击 .fit-checkbox 标签容器，原生 input 被自定义视觉覆盖）
  await multi.locator('tbody tr').nth(0).locator('.fit-checkbox').click()
  await expect(state).toHaveText('已选：陈立')
  await expect(headerBox).toHaveAttribute('aria-checked', 'mixed')
  // 不可选行（age=17）禁用
  await expect(multi.locator('tbody tr').nth(2).locator('input[type="checkbox"]')).toBeDisabled()
  // 全选：仅 3 行可选
  await multi.locator('thead .fit-checkbox').click()
  await expect(state).toHaveText('已选：陈立、林晚、苏晴')
  await expect(headerBox).toBeChecked()
  // 再点全选：清空
  await multi.locator('thead .fit-checkbox').click()
  await expect(state).toHaveText('已选：')

  // 单选：选中替换
  const single = page.getByTestId('table-selection-single')
  const singleState = page.getByTestId('table-selection-single-state')
  await single.locator('tbody tr').nth(0).locator('.fit-checkbox').click()
  await expect(singleState).toHaveText('单选：陈立')
  await single.locator('tbody tr').nth(1).locator('.fit-checkbox').click()
  await expect(singleState).toHaveText('单选：林晚')
  await expect(single.locator('tbody input:checked')).toHaveCount(1)
})

test('Table：空态文案与合并单元格/合计行', async ({ page }) => {
  await page.goto('/demo/core/table/advanced?theme=light')
  // 空态：FitEmpty + 自定义文案
  const empty = page.getByTestId('table-advanced-empty')
  await expect(empty.locator('.fit-empty')).toBeVisible()
  await expect(empty).toContainText('没有符合条件的记录')

  // 合并：部门列首行 rowspan=2，次行该单元格隐藏（4 列 → 3 个 td）
  const merge = page.getByTestId('table-advanced-merge')
  await expect(merge.locator('td[rowspan="2"]')).toHaveCount(1)
  await expect(merge.locator('tbody tr').nth(0).locator('td')).toHaveCount(4)
  await expect(merge.locator('tbody tr').nth(1).locator('td')).toHaveCount(3)
  // 合计行：首列 sumText + summaryMethod 平均分
  const foot = merge.locator('tfoot')
  await expect(foot).toContainText('合计')
  await expect(foot).toContainText('平均分')
  await expect(foot).toContainText('89.0')
})

test('Table+Pagination：受控切片组合与 sizes 切换不重置页码', async ({ page }) => {
  await page.goto('/demo/core/table/composition?theme=light')
  const table = page.getByTestId('table-composition')
  const pagination = page.getByTestId('table-composition-pagination')
  const state = page.getByTestId('table-composition-state')

  await expect(table.locator('tbody tr')).toHaveCount(5)
  await expect(table.locator('tbody tr').first()).toContainText('记录 1')
  await expect(pagination).toContainText('共 23 条')

  // 下一页 → 外层切片更新
  await pagination.getByRole('button', { name: '下一页' }).click()
  await expect(state).toHaveText('第 2 页 / 每页 5 条')
  await expect(table.locator('tbody tr').first()).toContainText('记录 6')

  // sizes 切换：页码保持 2，切片按新条数重算
  await pagination.locator('select').selectOption('10')
  await expect(state).toHaveText('第 2 页 / 每页 10 条')
  await expect(table.locator('tbody tr')).toHaveCount(10)
  await expect(table.locator('tbody tr').first()).toContainText('记录 11')
})

// N01 表格加载状态契约 e2e：慢请求（虚拟时钟 3s）期间仅显示加载状态，
// 空态插槽（含重置按钮）整体退场不进入 Tab 序列；结束后零条记录恢复 empty 插槽。
test('Table：慢请求期间仅显示加载状态，空态与重置按钮不进入 Tab 序列', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') })
  await page.goto('/demo/core/table/advanced?theme=light')
  const table = page.getByTestId('table-advanced-loading')
  const reset = page.getByTestId('table-advanced-load-reset')

  // 初始空数据：空态插槽（FitEmpty + 重置按钮）可见，且重置按钮可聚焦
  await expect(table.locator('.fit-empty')).toBeVisible()
  await expect(reset).toBeVisible()
  await reset.focus()

  // 模拟慢请求（虚拟时钟 3000ms 不推进）：仅显示加载状态
  await page.getByTestId('table-advanced-load-empty').click()
  await expect(table.locator('.fit-loading--cover')).toBeVisible()
  await expect(table.locator('.fit-table__empty')).toHaveCount(0)
  await expect(reset).toHaveCount(0)
  await expect(table).not.toContainText('没有符合条件的记录')

  // 重置按钮不进入 Tab 序列：连续 Tab 焦点不落在重置按钮（元素已不在 DOM）
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press('Tab')
    const focused = await page.evaluate(
      () => (document.activeElement as HTMLElement | null)?.dataset.testid ?? '',
    )
    expect(focused).not.toBe('table-advanced-load-reset')
  }

  // 推进 3s：请求结束且结果为 0 条 → 恢复显示 empty 插槽（重置按钮回到 Tab 序列）
  await page.clock.runFor(3000)
  await expect(table.locator('.fit-loading--cover')).toHaveCount(0)
  await expect(table.locator('.fit-empty')).toBeVisible()
  await expect(reset).toBeVisible()
  await reset.focus()
})

// N01：数据刷新期间保持行内容与选中状态；loading 切换与同键刷新不重复发 selection-change。
test('Table：数据刷新期间保持行内容与选中状态，不重复发 selection-change', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') })
  await page.goto('/demo/core/table/advanced?theme=light')
  const table = page.getByTestId('table-advanced-loading')
  const rows = table.locator('tbody tr.fit-table__row')
  const events = page.getByTestId('table-advanced-load-events')

  // 首次请求返回数据：结束后渲染两行，尚无选中事件
  await page.getByTestId('table-advanced-load-data').click()
  await expect(table.locator('.fit-loading--cover')).toBeVisible()
  await expect(table.locator('.fit-table__empty')).toHaveCount(0)
  await page.clock.runFor(3000)
  await expect(table.locator('.fit-loading--cover')).toHaveCount(0)
  await expect(rows).toHaveCount(2)
  await expect(events).toHaveText('selection ×0')

  // 勾选第一行：selection ×1
  await rows.first().locator('.fit-checkbox').click()
  await expect(events).toHaveText('selection ×1')
  await expect(rows.first().locator('input[type="checkbox"]')).toBeChecked()

  // 再次请求（同键刷新，3s）：加载期间行内容与选中保持，无空态行
  await page.getByTestId('table-advanced-load-data').click()
  await expect(table.locator('.fit-loading--cover')).toBeVisible()
  await expect(rows).toHaveCount(2)
  await expect(rows.first()).toContainText('陈立')
  await expect(rows.first().locator('input[type="checkbox"]')).toBeChecked()
  await expect(table.locator('.fit-table__empty')).toHaveCount(0)
  await expect(events).toHaveText('selection ×1')

  // 请求结束（同主键替换引用）：选中保持且不重复发 selection-change
  await page.clock.runFor(3000)
  await expect(table.locator('.fit-loading--cover')).toHaveCount(0)
  await expect(rows).toHaveCount(2)
  await expect(rows.first()).toContainText('陈立')
  await expect(rows.first().locator('input[type="checkbox"]')).toBeChecked()
  await expect(events).toHaveText('selection ×1')
})

test('Pagination：页码/prev/next 边界与键盘可达', async ({ page }) => {
  await page.goto('/demo/core/pagination/basic?theme=light')
  const nav = page.getByTestId('pagination-basic')
  await expect(nav).toHaveAttribute('aria-label', '分页')
  const prev = nav.getByRole('button', { name: '上一页' })
  const next = nav.getByRole('button', { name: '下一页' })
  await expect(prev).toBeDisabled()

  // 键盘：Tab 聚焦 next + Enter
  await next.focus()
  await page.keyboard.press('Enter')
  await expect(nav.locator('[aria-current="page"]')).toHaveText('2')
  // 末页：先点窗尾第 7 页使滑窗右移（4..10），再点第 10 页
  await nav.getByRole('button', { name: '第 7 页' }).click()
  await nav.getByRole('button', { name: '第 10 页' }).click()
  await expect(next).toBeDisabled()
  await prev.click()
  await expect(nav.locator('[aria-current="page"]')).toHaveText('9')
})

test('Pagination：jumper 钳制/Enter 单次提交与 sizes 联动页数', async ({ page }) => {
  await page.goto('/demo/core/pagination/full?theme=light')
  const nav = page.getByTestId('pagination-full')
  const state = page.getByTestId('pagination-full-state')
  const ccCount = page.getByTestId('pagination-full-cc-count')
  const jumper = nav.getByRole('spinbutton', { name: '前往页码' })

  // 越界输入钳制到末页（402/20 → 21 页）；单次 Enter 只 emit 一次 current-change（不双发）
  await jumper.fill('99')
  await jumper.press('Enter')
  await expect(state).toHaveText('第 21 页 / 每页 20 条')
  await expect(nav.locator('[aria-current="page"]')).toHaveText('21')
  await expect(ccCount).toHaveText('current-change ×1')
  // 下界钳制
  await jumper.fill('0')
  await jumper.press('Enter')
  await expect(state).toHaveText('第 1 页 / 每页 20 条')
  await expect(ccCount).toHaveText('current-change ×2')
  // sizes 切换不重置页码、不 emit current-change，页数按新条数重算（402/50 → 9 页）
  await nav.locator('select').selectOption('50')
  await expect(state).toHaveText('第 1 页 / 每页 50 条')
  await expect(ccCount).toHaveText('current-change ×2')
  await jumper.fill('99')
  await jumper.press('Enter')
  await expect(state).toHaveText('第 9 页 / 每页 50 条')
  await expect(ccCount).toHaveText('current-change ×3')
  await expect(nav.getByRole('button', { name: '第 10 页' })).toHaveCount(0)
})

// 画廊侧静态展示态（baseURL 覆盖为 component-gallery 宿主）。
test.describe('画廊 C09 分片', () => {
  test.use({ baseURL: 'http://localhost:' + (process.env.FIT_GALLERY_TEST_PORT ?? 5310) })

  test('排序/选择半选/合并/空态/分页矩阵与暗色切换', async ({ page }) => {
    await page.goto('/?theme=light')
    const section = page.getByTestId('gallery-c09')
    await expect(section).toBeVisible()
    await expect(section.locator('.fit-table')).toHaveCount(7)
    await expect(section.locator('.fit-pagination')).toHaveCount(6)

    // 排序摆拍：降序 95 分居首
    await expect(page.getByTestId('gallery-table-sort').locator('tbody tr').first()).toContainText(
      '赵一鸣',
    )
    // 选择摆拍：首行选中 → 表头半选
    await expect(
      page.getByTestId('gallery-table-selection').locator('thead input[type="checkbox"]'),
    ).toHaveAttribute('aria-checked', 'mixed')
    // 合并 + 合计
    await expect(page.getByTestId('gallery-table-merge').locator('td[rowspan="2"]')).toHaveCount(1)
    await expect(page.getByTestId('gallery-table-merge').locator('tfoot')).toContainText('275')
    // 空态
    await expect(page.getByTestId('gallery-table-empty').locator('.fit-empty')).toBeVisible()

    // 主题切换传导到分片内组件
    await page.getByTestId('gallery-theme-toggle').click()
    await expect(page.locator('.fit-gallery')).toHaveAttribute('data-fit-theme', 'dark')
    await expect(page.getByTestId('gallery-pagination-full')).toBeVisible()
  })
})
