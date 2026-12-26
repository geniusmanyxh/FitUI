import {
  disableAnimations,
  expect,
  expectAccessible,
  test,
} from '../../../internal/testing/src/playwright/index'
import { meetsContrast } from '../../../internal/testing/src/contrast'

// 画廊侧 spec：baseURL 覆盖为 component-gallery 宿主（ADR-003 第 4/5 节）。
test.use({ baseURL: 'http://localhost:' + (process.env.FIT_GALLERY_TEST_PORT ?? 5310) })

test('画廊亮色无 serious/critical 无障碍违规', async ({ page }) => {
  await page.goto('/?theme=light')
  await disableAnimations(page)
  await expect(page.getByRole('heading', { name: 'FitUI 组件画廊' })).toBeVisible()
  await expectAccessible(page)
})

test('画廊暗色无 serious/critical 无障碍违规', async ({ page }) => {
  await page.goto('/?theme=dark')
  await disableAnimations(page)
  await expect(page.getByRole('heading', { name: 'FitUI 组件画廊' })).toBeVisible()
  await expectAccessible(page)
})

test('主要按钮实心配色对比度满足 WCAG AA', async ({ page }) => {
  await page.goto('/')
  const button = page.getByTestId('gallery-size-md')
  const { fg, bg } = await button.evaluate((el) => {
    const style = getComputedStyle(el)
    return { fg: style.color, bg: style.backgroundColor }
  })
  expect(meetsContrast(fg, bg, 'text')).toBe(true)
})
