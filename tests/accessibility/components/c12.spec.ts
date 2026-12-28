import {
  disableAnimations,
  expect,
  expectAccessible,
  test,
} from '../../../internal/testing/src/playwright/index'

// C12 无障碍验收：playground 新示例明暗两主题 axe 零 serious/critical 违规
//（固定列/列宽手柄 separator、树形与行展开 aria-expanded/aria-busy、虚拟滚动 aria-rowcount）。
const demos = [
  ['table/remote-sort', 'table-remote-sort'],
  ['table/controlled-selection', 'table-controlled-selection'],
  ['table/fixed-columns', 'table-fixed-columns'],
  ['table/column-resize', 'table-column-resize'],
  ['table/tree', 'table-tree'],
  ['table/virtual', 'table-virtual'],
  ['table/expand', 'table-expand'],
  ['table/column-config', 'table-column-config'],
] as const

for (const theme of ['light', 'dark'] as const) {
  for (const [demo, testid] of demos) {
    test(`${demo} ${theme} 无 serious/critical 无障碍违规`, async ({ page }) => {
      await page.goto(`/demo/core/${demo}?theme=${theme}`)
      await expect(page.getByTestId(testid)).toBeVisible()
      await expectAccessible(page)
    })
  }
}

// 动态交互态：加载/展开/滚动/列配置变更后再次采样。
test.describe('动态交互态', () => {
  test('远程排序 loading 态无障碍违规为零', async ({ page }) => {
    await page.goto('/demo/core/table/remote-sort?theme=light')
    await page.getByTestId('table-remote-sort').locator('.fit-table__sort-trigger').click()
    await expect(page.getByTestId('table-remote-sort').locator('.fit-loading--cover')).toBeVisible()
    await expectAccessible(page)
  })

  test('树形展开与懒加载加载态无障碍违规为零', async ({ page }) => {
    await page.goto('/demo/core/table/tree?theme=light')
    const table = page.getByTestId('table-tree')
    const rows = table.locator('tbody tr.fit-table__row')
    await rows.first().locator('.fit-table__tree-toggle').click()
    await expect(rows).toHaveCount(5)
    await expectAccessible(page)
    const lazyToggle = table
      .locator('tbody tr.fit-table__row', { hasText: '市场中心' })
      .locator('.fit-table__tree-toggle')
    await lazyToggle.click()
    await expect(lazyToggle).toHaveAttribute('aria-busy', 'true')
    await expectAccessible(page)
    await expect(
      table.locator('tbody tr.fit-table__row', { hasText: '市场中心一组' }),
    ).toBeVisible()
    await expectAccessible(page)
  })

  test('虚拟滚动滚动后无障碍违规为零', async ({ page }) => {
    await page.goto('/demo/core/table/virtual?theme=light')
    const table = page.getByTestId('table-virtual')
    await table.evaluate((el) => {
      el.scrollTop = 4000
      el.dispatchEvent(new Event('scroll'))
    })
    await expect(table.locator('tbody tr.fit-table__row').first()).toContainText('用户 96')
    await expectAccessible(page)
  })

  test('行展开态无障碍违规为零', async ({ page }) => {
    await page.goto('/demo/core/table/expand?theme=light')
    const table = page.getByTestId('table-expand')
    await table.locator('.fit-table__expand-trigger').first().click()
    await expect(table.locator('.fit-table__expand-row')).toBeVisible()
    await expectAccessible(page)
  })

  test('列配置切换显隐与顺序后无障碍违规为零', async ({ page }) => {
    await page.goto('/demo/core/table/column-config?theme=light')
    await page.getByTestId('column-config-toggle-email').locator('.fit-checkbox').click()
    await page.getByTestId('column-config-order-name').click()
    await expect(page.getByTestId('table-column-config').locator('thead th').first()).toContainText(
      '姓名',
    )
    await expectAccessible(page)
  })

  test('列宽手柄键盘聚焦态无障碍违规为零', async ({ page }) => {
    await page.goto('/demo/core/table/column-resize?theme=dark')
    const handle = page
      .getByTestId('table-column-resize')
      .getByRole('separator', { name: '调整姓名列宽' })
    const initialWidth = Number(await handle.getAttribute('aria-valuenow'))
    await handle.focus()
    await page.keyboard.press('ArrowRight')
    await expect(handle).toHaveAttribute('aria-valuenow', String(initialWidth + 10))
    await expectAccessible(page)
  })
})

// 画廊侧（C09 分片既有 Table/Pagination 矩阵）：baseURL 覆盖为 component-gallery 宿主。
test.describe('画廊 C12 回归', () => {
  test.use({ baseURL: 'http://localhost:' + (process.env.FIT_GALLERY_TEST_PORT ?? 5310) })

  for (const theme of ['light', 'dark'] as const) {
    test(`画廊 ${theme} 无 serious/critical 无障碍违规`, async ({ page }) => {
      await page.goto(`/?theme=${theme}`)
      await disableAnimations(page)
      await expect(page.getByTestId('gallery-c09')).toBeVisible()
      await expectAccessible(page)
    })
  }
})
