import { expect, test } from '../../../internal/testing/src/playwright/index'

// D02 交付项 2：?theme=light|dark 初始主题（缺省 light）；独立访问切换持久化 fit-theme。

test('?theme=dark 指定初始暗色主题', async ({ page }) => {
  await page.goto('/?theme=dark')
  await expect(page.locator('html')).toHaveAttribute('data-fit-theme', 'dark')
  await expect(page.locator('.fit-config-provider').first()).toHaveAttribute(
    'data-fit-theme',
    'dark',
  )
})

test('缺省初始主题为 light', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('data-fit-theme', 'light')
})

test('独立访问切换主题持久化到 fit-theme 并在刷新后保持', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: '切换主题' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-fit-theme', 'dark')
  expect(await page.evaluate(() => localStorage.getItem('fit-theme'))).toBe('dark')

  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-fit-theme', 'dark')
})

test('URL 主题优先于持久化选择且不回写存储', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: '切换主题' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-fit-theme', 'dark')

  await page.goto('/?theme=light')
  await expect(page.locator('html')).toHaveAttribute('data-fit-theme', 'light')
  expect(await page.evaluate(() => localStorage.getItem('fit-theme'))).toBe('dark')
})
