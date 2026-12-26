import {
  expect,
  stabilizeForVisual,
  test,
  VISUAL_MAX_DIFF_PIXEL_RATIO,
} from '../../../internal/testing/src/playwright/index'

// Q04 视觉缺口补全：C01 分片（Button/Icon/Divider）此前无分片级 Light/Dark 基准
// （仅整页 gallery-light/dark 覆盖）。c01.vue 为多 section 根且无包裹 testid，
// 按标题定位三个代表性 section 截图；不触碰 c01.vue 与他人基准（ADR-004 第 2 节）。
// threshold: 0（逐像素颜色零容忍，a01 先例），比例阈值沿用全局常量。
test.use({ baseURL: 'http://localhost:' + (process.env.FIT_GALLERY_TEST_PORT ?? 5310) })

const sections = [
  ['button', 'Button 变体 × 语义色'],
  ['icon', 'Icon 尺寸 / 可访问名称 / 注册表'],
  ['divider', 'Divider 方向 / 线型 / 文字位置'],
] as const

for (const theme of ['light', 'dark'] as const) {
  for (const [name, heading] of sections) {
    test(`C01 ${name} 画廊${theme === 'light' ? '亮色' : '暗色'}基准`, async ({ page }) => {
      await page.goto(`/?theme=${theme}`)
      const section = page
        .locator('section.fit-gallery__section')
        .filter({ has: page.getByRole('heading', { name: heading, exact: true }) })
      await expect(section).toBeVisible()
      await stabilizeForVisual(page, theme)
      await expect(section).toHaveScreenshot(`q04-c01-${name}-${theme}.png`, {
        threshold: 0,
        maxDiffPixelRatio: VISUAL_MAX_DIFF_PIXEL_RATIO,
      })
    })
  }
}
