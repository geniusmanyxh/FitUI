import type { Page } from '@playwright/test'
import {
  disableAnimations,
  expect,
  expectAccessible,
  test,
} from '../../../internal/testing/src/playwright/index'

// C15 订单管理参考应用无障碍：axe-core 断言（禁未处理 serious/critical），
// 覆盖明暗主视图、编辑抽屉、模拟与日志视图、错误态、空数据态、确认弹窗与移动端。

const ADMIN_URL = 'http://localhost:' + (process.env.FIT_ADMIN_TEST_PORT ?? 5148)

test.use({ baseURL: ADMIN_URL })

function isMobile(page: Page): boolean {
  return (page.viewportSize()?.width ?? 1440) < 768
}

async function openApp(page: Page, theme: 'light' | 'dark' = 'light'): Promise<void> {
  await page.goto(`/?theme=${theme}`)
  // 桌面视口为表格行；<768px 视口为 N02 订单摘要卡片（等价业务布局）
  const recordItems = isMobile(page)
    ? page.locator('[data-testid="admin-order-card"]')
    : page.locator('[data-testid="admin-table"] .fit-table__row')
  await expect(recordItems).toHaveCount(5)
  const loadingCover = isMobile(page)
    ? page.locator('[data-testid="admin-mobile-list"] .fit-loading--cover')
    : page.locator('[data-testid="admin-table"] .fit-loading--cover')
  await expect(loadingCover).toHaveCount(0)
}

for (const theme of ['light', 'dark'] as const) {
  test(`admin-example ${theme} 主视图无 serious/critical 无障碍违规`, async ({ page }) => {
    await openApp(page, theme)
    await disableAnimations(page)
    await expectAccessible(page)
  })
}

test('admin-example 编辑抽屉打开态无 serious/critical 无障碍违规', async ({ page }) => {
  await openApp(page)
  await page.click('[data-testid="admin-edit-ORD-2026-1001"]')
  await expect(page.locator('[data-testid="admin-drawer"]')).toBeVisible()
  await disableAnimations(page)
  await expectAccessible(page)
})

test('admin-example 模拟与日志视图无 serious/critical 无障碍违规', async ({ page }) => {
  await openApp(page)
  await page.getByRole('tab', { name: '模拟与日志' }).click()
  await expect(page.locator('[data-testid="admin-debug"]')).toBeVisible()
  await disableAnimations(page)
  await expectAccessible(page)
})

test('admin-example 列表错误态无 serious/critical 无障碍违规', async ({ page }) => {
  await openApp(page)
  await page.getByRole('tab', { name: '模拟与日志' }).click()
  await page.locator('[data-testid="admin-sim-fail-list"]').click()
  await page.getByRole('tab', { name: '订单列表' }).click()
  await page.click('[data-testid="admin-refresh"]')
  await expect(page.locator('[data-testid="admin-list-error"]')).toBeVisible()
  await disableAnimations(page)
  await expectAccessible(page)
})

test('admin-example 空数据态无 serious/critical 无障碍违规', async ({ page }) => {
  await openApp(page)
  await page.getByRole('tab', { name: '模拟与日志' }).click()
  await page.locator('[data-testid="admin-sim-empty"]').click()
  await page.getByRole('tab', { name: '订单列表' }).click()
  await page.click('[data-testid="admin-refresh"]')
  await expect(page.locator('[data-testid="admin-empty"]')).toBeVisible()
  await disableAnimations(page)
  await expectAccessible(page)
})

test('admin-example 批量取消确认弹窗无 serious/critical 无障碍违规', async ({ page }) => {
  await openApp(page)
  await page
    .locator('[data-testid="admin-table"] .fit-table__row')
    .first()
    .locator('label.fit-checkbox')
    .click()
  await page.click('[data-testid="admin-batch-cancel"]')
  await expect(page.locator('[data-testid="admin-confirm-cancel"]')).toBeVisible()
  await disableAnimations(page)
  await expectAccessible(page)
})

test.describe('mobile-390', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('admin-example 移动端主视图与抽屉无 serious/critical 无障碍违规', async ({ page }) => {
    await openApp(page)
    await disableAnimations(page)
    await expectAccessible(page)
    await page.click('[data-testid="admin-edit-ORD-2026-1001"]')
    await expect(page.locator('[data-testid="admin-drawer"]')).toBeVisible()
    await disableAnimations(page)
    await expectAccessible(page)
  })
})
