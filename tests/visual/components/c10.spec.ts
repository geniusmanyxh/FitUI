import {
  expect,
  stabilizeForVisual,
  test,
  VISUAL_MAX_DIFF_PIXEL_RATIO,
} from '../../../internal/testing/src/playwright/index'

// C10 画廊视觉基准：baseURL 覆盖为 component-gallery 宿主（ADR-003 第 4/5 节）。
// 按 gallery-c10 分片 locator 截图（非整页），避免其他任务分片接入导致基准漂移。
// threshold: 0（任务卡约定：逐像素颜色零容忍），比例阈值沿用全局约定常量。
test.use({ baseURL: 'http://localhost:' + (process.env.FIT_GALLERY_TEST_PORT ?? 5310) })

test('C10 画廊亮色基准', async ({ page }) => {
  await page.goto('/?theme=light')
  const section = page.getByTestId('gallery-c10')
  await expect(section).toBeVisible()
  await stabilizeForVisual(page, 'light')
  await expect(section).toHaveScreenshot('c10-light.png', {
    threshold: 0,
    maxDiffPixelRatio: VISUAL_MAX_DIFF_PIXEL_RATIO,
  })
})

test('C10 画廊暗色基准', async ({ page }) => {
  await page.goto('/?theme=dark')
  const section = page.getByTestId('gallery-c10')
  await expect(section).toBeVisible()
  await stabilizeForVisual(page, 'dark')
  await expect(section).toHaveScreenshot('c10-dark.png', {
    threshold: 0,
    maxDiffPixelRatio: VISUAL_MAX_DIFF_PIXEL_RATIO,
  })
})
