import {
  expect,
  stabilizeForVisual,
  test,
  VISUAL_MAX_DIFF_PIXEL_RATIO,
} from '../../../internal/testing/src/playwright/index'

// C02 展示组件分片视觉基准：逐 section 截图（light/dark 共 8 张）。
// 整页 gallery-light/dark 基准由 Lead 接线后统一复跑，本 spec 不触碰。
test.use({ baseURL: 'http://localhost:' + (process.env.FIT_GALLERY_TEST_PORT ?? 5310) })

const sections = ['tag', 'badge', 'avatar', 'progress'] as const

for (const theme of ['light', 'dark'] as const) {
  test(`C02 展示组件${theme === 'light' ? '亮色' : '暗色'}基准`, async ({ page }) => {
    await page.goto(`/?theme=${theme}`)
    await expect(page.getByRole('heading', { name: 'FitUI 组件画廊' })).toBeVisible()
    await stabilizeForVisual(page, theme)

    // 确定性等待：成功图渲染完成、两个 404 头像均完成回退（img 消失）
    await expect(page.getByTestId('gallery-c02-avatar-img').locator('img')).toBeVisible()
    const textFallback = page.getByTestId('gallery-c02-avatar-fallback')
    const iconFallback = page.getByTestId('gallery-c02-avatar-icon-fallback')
    await expect(textFallback.locator('img')).toHaveCount(0)
    await expect(textFallback).toHaveText('回退')
    await expect(iconFallback.locator('img')).toHaveCount(0)
    await expect(iconFallback.locator('.fit-avatar__icon svg')).toBeVisible()

    for (const name of sections) {
      await expect(page.getByTestId(`gallery-c02-section-${name}`)).toHaveScreenshot(
        `c02-${name}-${theme}.png`,
        { maxDiffPixelRatio: VISUAL_MAX_DIFF_PIXEL_RATIO },
      )
    }
  })
}
