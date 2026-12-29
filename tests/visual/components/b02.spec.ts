import {
  expect,
  stabilizeForVisual,
  test,
  VISUAL_MAX_DIFF_PIXEL_RATIO,
} from '../../../internal/testing/src/playwright/index'

// B02 FitDateRangePicker 视觉基准：playground 演示页（明暗两套）。
// 状态矩阵示例静态摆拍（浮层默认关闭）；展开态基准按双面板浮层 locator 截图。

test('B02 状态示例亮色基准', async ({ page }) => {
  await page.goto('/demo/core/date-range-picker/states?theme=light')
  const section = page.getByTestId('date-range-picker-states')
  await expect(section).toBeVisible()
  await stabilizeForVisual(page, 'light')
  await expect(section).toHaveScreenshot('b02-light.png', {
    maxDiffPixelRatio: VISUAL_MAX_DIFF_PIXEL_RATIO,
  })
})

test('B02 状态示例暗色基准', async ({ page }) => {
  await page.goto('/demo/core/date-range-picker/states?theme=dark')
  const section = page.getByTestId('date-range-picker-states')
  await expect(section).toBeVisible()
  await stabilizeForVisual(page, 'dark')
  await expect(section).toHaveScreenshot('b02-dark.png', {
    maxDiffPixelRatio: VISUAL_MAX_DIFF_PIXEL_RATIO,
  })
})

test('B02 双面板浮层亮色基准', async ({ page }) => {
  await page.goto('/demo/core/date-range-picker/basic?theme=light')
  await page
    .getByTestId('date-range-picker-basic')
    .locator('.fit-date-range-picker__trigger')
    .click()
  const panel = page.locator('.fit-date-range-picker__panel:visible')
  await expect(panel).toBeVisible()
  await stabilizeForVisual(page, 'light')
  await expect(panel).toHaveScreenshot('b02-panel-light.png', {
    maxDiffPixelRatio: VISUAL_MAX_DIFF_PIXEL_RATIO,
  })
})

test('B02 双面板浮层暗色基准', async ({ page }) => {
  await page.goto('/demo/core/date-range-picker/basic?theme=dark')
  await page
    .getByTestId('date-range-picker-basic')
    .locator('.fit-date-range-picker__trigger')
    .click()
  const panel = page.locator('.fit-date-range-picker__panel:visible')
  await expect(panel).toBeVisible()
  await stabilizeForVisual(page, 'dark')
  await expect(panel).toHaveScreenshot('b02-panel-dark.png', {
    maxDiffPixelRatio: VISUAL_MAX_DIFF_PIXEL_RATIO,
  })
})
