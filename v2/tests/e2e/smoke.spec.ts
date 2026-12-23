import { expect, test } from '../../internal/testing/src/playwright/index'

// 冒烟：playground 真实挂载（Vapor）+ 按钮点击计数。
test('playground 挂载并响应点击计数', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByRole('heading', { name: 'FitUI 2.0 Vapor Playground' })).toBeVisible()

  const button = page.getByRole('button', { name: /count/ })
  await expect(button).toHaveText('count: 0')

  await button.click()
  await expect(button).toHaveText('count: 1')

  await button.click()
  await expect(button).toHaveText('count: 2')
})
