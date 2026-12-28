import {
  expect,
  stabilizeForVisual,
  test,
  VISUAL_MAX_DIFF_PIXEL_RATIO,
} from '../../../internal/testing/src/playwright/index'

// B04 FitUpload 视觉基准：playground 演示页 states 示例（明暗两套）。
// 静态展示尺寸、状态与五种文件状态（待上传/上传中/成功/失败/已取消）。

test('B04 状态示例亮色基准', async ({ page }) => {
  await page.goto('/demo/core/upload/states?theme=light')
  const section = page.getByTestId('upload-states')
  await expect(section).toBeVisible()
  await stabilizeForVisual(page, 'light')
  await expect(section).toHaveScreenshot('b04-light.png', {
    maxDiffPixelRatio: VISUAL_MAX_DIFF_PIXEL_RATIO,
  })
})

test('B04 状态示例暗色基准', async ({ page }) => {
  await page.goto('/demo/core/upload/states?theme=dark')
  const section = page.getByTestId('upload-states')
  await expect(section).toBeVisible()
  await stabilizeForVisual(page, 'dark')
  await expect(section).toHaveScreenshot('b04-dark.png', {
    maxDiffPixelRatio: VISUAL_MAX_DIFF_PIXEL_RATIO,
  })
})
