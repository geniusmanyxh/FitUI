import {
  expect,
  stabilizeForVisual,
  test,
  VISUAL_MAX_DIFF_PIXEL_RATIO,
} from '../../../internal/testing/src/playwright/index'

// B06 FitGrid / FitGridItem 视觉基准：playground 演示页 states 示例（明暗两套）。
// 静态展示嵌套栅格、条件渲染、v-for 列表、窄屏响应式与边界场景。

test('B06 状态示例亮色基准', async ({ page }) => {
  await page.goto('/demo/core/grid/states?theme=light')
  const section = page.getByTestId('grid-states')
  await expect(section).toBeVisible()
  await stabilizeForVisual(page, 'light')
  await expect(section).toHaveScreenshot('b06-light.png', {
    maxDiffPixelRatio: VISUAL_MAX_DIFF_PIXEL_RATIO,
  })
})

test('B06 状态示例暗色基准', async ({ page }) => {
  await page.goto('/demo/core/grid/states?theme=dark')
  const section = page.getByTestId('grid-states')
  await expect(section).toBeVisible()
  await stabilizeForVisual(page, 'dark')
  await expect(section).toHaveScreenshot('b06-dark.png', {
    maxDiffPixelRatio: VISUAL_MAX_DIFF_PIXEL_RATIO,
  })
})
