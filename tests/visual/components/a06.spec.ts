import {
  expect,
  stabilizeForVisual,
  test,
  VISUAL_MAX_DIFF_PIXEL_RATIO,
} from '../../../internal/testing/src/playwright/index'

// A06 画廊视觉基准：baseURL 覆盖为 component-gallery 宿主（ADR-003 第 4/5 节）。
// 按 gallery-a06 分片 locator 截图（非整页），避免其他任务分片接入导致基准漂移。
// threshold: 0（任务卡约定：逐像素颜色零容忍），比例阈值沿用全局约定常量。
test.use({ baseURL: 'http://localhost:' + (process.env.FIT_GALLERY_TEST_PORT ?? 5310) })

for (const theme of ['light', 'dark'] as const) {
  test(`A06 画廊${theme === 'light' ? '亮色' : '暗色'}基准`, async ({ page }) => {
    await page.goto(`/?theme=${theme}`)
    const section = page.getByTestId('gallery-a06')
    await expect(section).toBeVisible()
    await stabilizeForVisual(page, theme)
    await expect(section).toHaveScreenshot(`a06-${theme}.png`, {
      threshold: 0,
      maxDiffPixelRatio: VISUAL_MAX_DIFF_PIXEL_RATIO,
    })
  })
}
