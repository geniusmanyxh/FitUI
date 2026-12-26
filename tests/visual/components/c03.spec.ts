import { expect, stabilizeForVisual, test } from '../../../internal/testing/src/playwright/index'

// C03 画廊侧视觉基准：按 c03-sections 容器截图，避免整页基准随其他分片漂移。
// stabilizeForVisual 关闭动画（含 Skeleton shimmer），避免快照抖动。
test.use({ baseURL: 'http://localhost:' + (process.env.FIT_GALLERY_TEST_PORT ?? 5310) })

test('C03 组件矩阵亮色基准', async ({ page }) => {
  await page.goto('/?theme=light')
  const sections = page.getByTestId('c03-sections')
  await expect(sections).toBeVisible()
  await stabilizeForVisual(page, 'light')
  await expect(sections).toHaveScreenshot('c03-light.png', { maxDiffPixelRatio: 0.002 })
})

test('C03 组件矩阵暗色基准', async ({ page }) => {
  await page.goto('/?theme=dark')
  const sections = page.getByTestId('c03-sections')
  await expect(sections).toBeVisible()
  await stabilizeForVisual(page, 'dark')
  await expect(sections).toHaveScreenshot('c03-dark.png', { maxDiffPixelRatio: 0.002 })
})
