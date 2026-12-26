import { expect, test } from '../../internal/testing/src/playwright/index'

// 冒烟：playground 真实挂载（Vapor）+ 首页索引可进入演示页。
test('playground 挂载并可经索引进入演示', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByRole('heading', { name: 'FitUI 2.0 Vapor Playground' })).toBeVisible()

  await page.getByRole('link', { name: 'core/config-provider/basic' }).click()
  expect(new URL(page.url()).pathname).toBe('/demo/core/config-provider/basic')
  await expect(page.locator('.cp-example').first()).toBeVisible()
})
