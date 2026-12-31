import type { Page } from '@playwright/test'
import {
  disableAnimations,
  expect,
  expectAccessible,
  test,
} from '../../../internal/testing/src/playwright/index'

// R05 迁移参考应用无障碍：axe-core 断言（禁未处理 serious/critical），
// 覆盖明暗主视图、表单校验错误态、成员抽屉、确认弹窗、迁移对照区块与移动端。

const APP_URL = 'http://localhost:' + (process.env.FIT_MIGRATION_TEST_PORT ?? 5153)

test.use({ baseURL: APP_URL })

async function openApp(page: Page, theme: 'light' | 'dark' = 'light'): Promise<void> {
  await page.goto(`/?theme=${theme}`)
  await expect(page.locator('[data-testid="mig-app"]')).toBeVisible()
  await expect(page.locator('[data-testid="mig-team-table"] .fit-table__row')).toHaveCount(6)
}

for (const theme of ['light', 'dark'] as const) {
  test(`migration-example ${theme} 主视图无 serious/critical 无障碍违规`, async ({ page }) => {
    await openApp(page, theme)
    await disableAnimations(page)
    await expectAccessible(page)
  })
}

test('migration-example 表单校验错误态无 serious/critical 无障碍违规', async ({ page }) => {
  await openApp(page)
  await page.locator('[data-testid="mig-name"] input').fill('')
  await page.locator('[data-testid="mig-email"] input').fill('bad-email')
  await page.click('[data-testid="mig-save"]')
  await expect(page.locator('.fit-form-item__error').first()).toBeVisible()
  await expect(page.locator('.fit-message').first()).toBeVisible()
  await disableAnimations(page)
  await expectAccessible(page)
})

test('migration-example 成员抽屉打开态无 serious/critical 无障碍违规', async ({ page }) => {
  await openApp(page)
  await page.click('[data-testid="mig-view-m-002"]')
  await expect(page.locator('[data-testid="mig-member-drawer"]')).toBeVisible()
  await disableAnimations(page)
  await expectAccessible(page)
})

test('migration-example 确认移除弹窗无 serious/critical 无障碍违规', async ({ page }) => {
  await openApp(page)
  await page.click('[data-testid="mig-view-m-002"]')
  await expect(page.locator('[data-testid="mig-member-drawer"]')).toBeVisible()
  await page.click('[data-testid="mig-remove-member"]')
  await expect(page.locator('[data-testid="mig-confirm-text"]')).toBeVisible()
  await disableAnimations(page)
  await expectAccessible(page)
})

test('migration-example 迁移对照区块无 serious/critical 无障碍违规', async ({ page }) => {
  await openApp(page)
  await page.locator('[data-testid="mig-compare"]').scrollIntoViewIfNeeded()
  await expect(page.locator('[data-testid="mig-compare"]')).toBeVisible()
  await disableAnimations(page)
  await expectAccessible(page)
})

test.describe('mobile-390', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('migration-example 移动端主视图与抽屉无 serious/critical 无障碍违规', async ({ page }) => {
    await openApp(page)
    await disableAnimations(page)
    await expectAccessible(page)
    await page.click('[data-testid="mig-view-m-002"]')
    await expect(page.locator('[data-testid="mig-member-drawer"]')).toBeVisible()
    await disableAnimations(page)
    await expectAccessible(page)
  })
})
