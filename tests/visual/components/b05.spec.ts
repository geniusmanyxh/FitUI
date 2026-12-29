import {
  expect,
  stabilizeForVisual,
  test,
  VISUAL_MAX_DIFF_PIXEL_RATIO,
} from '../../../internal/testing/src/playwright/index'

// B05 FitSpace 视觉基准：playground 演示页 states 示例（明暗两套）。
// 静态展示嵌套、响应式换行、条件渲染与边界场景。

test('B05 状态示例亮色基准', async ({ page }) => {
  await page.goto('/demo/core/space/states?theme=light')
  const section = page.getByTestId('space-states')
  await expect(section).toBeVisible()
  await stabilizeForVisual(page, 'light')
  await expect(section).toHaveScreenshot('b05-light.png', {
    maxDiffPixelRatio: VISUAL_MAX_DIFF_PIXEL_RATIO,
  })
})

test('B05 状态示例暗色基准', async ({ page }) => {
  await page.goto('/demo/core/space/states?theme=dark')
  const section = page.getByTestId('space-states')
  await expect(section).toBeVisible()
  await stabilizeForVisual(page, 'dark')
  await expect(section).toHaveScreenshot('b05-dark.png', {
    maxDiffPixelRatio: VISUAL_MAX_DIFF_PIXEL_RATIO,
  })
})
