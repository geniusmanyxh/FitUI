import {
  expect,
  stabilizeForVisual,
  test,
  VISUAL_MAX_DIFF_PIXEL_RATIO,
} from '../../../internal/testing/src/playwright/index'

// B03 FitTimePicker 视觉基准：playground 演示页（明暗两套）。
// 状态矩阵示例静态摆拍（浮层默认关闭）；展开态基准按三列浮层 locator 截图。

test('B03 状态示例亮色基准', async ({ page }) => {
  await page.goto('/demo/core/time-picker/states?theme=light')
  const section = page.getByTestId('time-picker-states')
  await expect(section).toBeVisible()
  await stabilizeForVisual(page, 'light')
  await expect(section).toHaveScreenshot('b03-light.png', {
    maxDiffPixelRatio: VISUAL_MAX_DIFF_PIXEL_RATIO,
  })
})

test('B03 状态示例暗色基准', async ({ page }) => {
  await page.goto('/demo/core/time-picker/states?theme=dark')
  const section = page.getByTestId('time-picker-states')
  await expect(section).toBeVisible()
  await stabilizeForVisual(page, 'dark')
  await expect(section).toHaveScreenshot('b03-dark.png', {
    maxDiffPixelRatio: VISUAL_MAX_DIFF_PIXEL_RATIO,
  })
})

test('B03 三列浮层亮色基准', async ({ page }) => {
  await page.goto('/demo/core/time-picker/basic?theme=light')
  await page.getByTestId('time-picker-basic').locator('.fit-time-picker__trigger').click()
  const panel = page.locator('.fit-time-picker__panel:visible')
  await expect(panel).toBeVisible()
  await stabilizeForVisual(page, 'light')
  await expect(panel).toHaveScreenshot('b03-panel-light.png', {
    maxDiffPixelRatio: VISUAL_MAX_DIFF_PIXEL_RATIO,
  })
})

test('B03 三列浮层暗色基准', async ({ page }) => {
  await page.goto('/demo/core/time-picker/basic?theme=dark')
  await page.getByTestId('time-picker-basic').locator('.fit-time-picker__trigger').click()
  const panel = page.locator('.fit-time-picker__panel:visible')
  await expect(panel).toBeVisible()
  await stabilizeForVisual(page, 'dark')
  await expect(panel).toHaveScreenshot('b03-panel-dark.png', {
    maxDiffPixelRatio: VISUAL_MAX_DIFF_PIXEL_RATIO,
  })
})
