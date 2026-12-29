import {
  expect,
  stabilizeForVisual,
  test,
  VISUAL_MAX_DIFF_PIXEL_RATIO,
} from '../../../internal/testing/src/playwright/index'

// B01 FitDatePicker 视觉基准：playground 演示页（明暗两套）。
// 状态矩阵示例静态摆拍（浮层默认关闭）；展开态基准按浮层 locator 截图。

test('B01 状态示例亮色基准', async ({ page }) => {
  await page.goto('/demo/core/date-picker/states?theme=light')
  const section = page.getByTestId('date-picker-states')
  await expect(section).toBeVisible()
  await stabilizeForVisual(page, 'light')
  await expect(section).toHaveScreenshot('b01-light.png', {
    maxDiffPixelRatio: VISUAL_MAX_DIFF_PIXEL_RATIO,
  })
})

test('B01 状态示例暗色基准', async ({ page }) => {
  await page.goto('/demo/core/date-picker/states?theme=dark')
  const section = page.getByTestId('date-picker-states')
  await expect(section).toBeVisible()
  await stabilizeForVisual(page, 'dark')
  await expect(section).toHaveScreenshot('b01-dark.png', {
    maxDiffPixelRatio: VISUAL_MAX_DIFF_PIXEL_RATIO,
  })
})

test('B01 日历浮层亮色基准', async ({ page }) => {
  await page.goto('/demo/core/date-picker/basic?theme=light')
  await page.getByTestId('date-picker-basic').locator('.fit-date-picker__trigger').click()
  const panel = page.locator('.fit-date-picker__panel:visible')
  await expect(panel).toBeVisible()
  await stabilizeForVisual(page, 'light')
  await expect(panel).toHaveScreenshot('b01-panel-light.png', {
    maxDiffPixelRatio: VISUAL_MAX_DIFF_PIXEL_RATIO,
  })
})

test('B01 日历浮层暗色基准', async ({ page }) => {
  await page.goto('/demo/core/date-picker/basic?theme=dark')
  await page.getByTestId('date-picker-basic').locator('.fit-date-picker__trigger').click()
  const panel = page.locator('.fit-date-picker__panel:visible')
  await expect(panel).toBeVisible()
  await stabilizeForVisual(page, 'dark')
  await expect(panel).toHaveScreenshot('b01-panel-dark.png', {
    maxDiffPixelRatio: VISUAL_MAX_DIFF_PIXEL_RATIO,
  })
})
