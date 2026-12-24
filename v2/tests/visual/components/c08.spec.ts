import {
  expect,
  stabilizeForVisual,
  test,
  VISUAL_MAX_DIFF_PIXEL_RATIO,
} from '../../../internal/testing/src/playwright/index'

// C08 画廊视觉基准：baseURL 覆盖为 component-gallery 宿主（ADR-003 第 4/5 节）。
// 按 gallery-c08 分片 locator 截图（非整页），避免其他任务分片接入导致基准漂移。
test.use({ baseURL: 'http://localhost:' + (process.env.FIT_GALLERY_TEST_PORT ?? 5310) })

test('C08 画廊亮色基准', async ({ page }) => {
  await page.goto('/?theme=light')
  const section = page.getByTestId('gallery-c08')
  await expect(section).toBeVisible()
  await stabilizeForVisual(page, 'light')
  await expect(section).toHaveScreenshot('c08-light.png', {
    maxDiffPixelRatio: VISUAL_MAX_DIFF_PIXEL_RATIO,
  })
})

test('C08 画廊暗色基准', async ({ page }) => {
  await page.goto('/?theme=dark')
  const section = page.getByTestId('gallery-c08')
  await expect(section).toBeVisible()
  await stabilizeForVisual(page, 'dark')
  await expect(section).toHaveScreenshot('c08-dark.png', {
    maxDiffPixelRatio: VISUAL_MAX_DIFF_PIXEL_RATIO,
  })
})
