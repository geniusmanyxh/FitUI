import {
  expect,
  stabilizeForVisual,
  test,
  VISUAL_MAX_DIFF_PIXEL_RATIO,
} from '../../../internal/testing/src/playwright/index'

// A04 画廊视觉基准：baseURL 覆盖为 component-gallery 宿主（ADR-003 第 4/5 节）。
// 按 gallery-a04 分片 locator 截图（非整页），避免其他任务分片接入导致基准漂移。
// threshold: 0（任务卡约定：逐像素颜色零容忍），比例阈值沿用全局约定常量。
test.use({ baseURL: 'http://localhost:' + (process.env.FIT_GALLERY_TEST_PORT ?? 5310) })

for (const theme of ['light', 'dark'] as const) {
  test(`A04 画廊${theme === 'light' ? '亮色' : '暗色'}基准`, async ({ page }) => {
    await page.goto(`/?theme=${theme}`)
    const section = page.getByTestId('gallery-a04')
    await expect(section).toBeVisible()
    // 本地 SVG 缩略图加载完成后再截图，避免未加载中间帧
    const thumb = section.locator('img.fit-ai-attachments__thumb').first()
    await expect(thumb).toBeVisible()
    await expect
      .poll(() => thumb.evaluate((el) => (el as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0)
    await stabilizeForVisual(page, theme)
    await expect(section).toHaveScreenshot(`a04-${theme}.png`, {
      threshold: 0,
      maxDiffPixelRatio: VISUAL_MAX_DIFF_PIXEL_RATIO,
    })
  })
}
