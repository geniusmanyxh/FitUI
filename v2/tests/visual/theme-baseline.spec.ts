import {
  expect,
  expectVisualBaseline,
  stabilizeForVisual,
  test,
} from '../../internal/testing/src/playwright/index'

// 视觉基准：固定视口（visual-chromium=1440×900）、关动画、等字体、maxDiffPixelRatio=0.002。
// 暗色令牌由 P02 并行落地；当前 playground 尚无暗色样式，dark 基准先按 data-fit-theme 约定建立。

test('playground 亮色基准', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'FitUI 2.0 Vapor Playground' })).toBeVisible()
  await stabilizeForVisual(page, 'light')
  await expectVisualBaseline(page, 'playground-light')
})

test('playground 暗色基准', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'FitUI 2.0 Vapor Playground' })).toBeVisible()
  await stabilizeForVisual(page, 'dark')
  await expectVisualBaseline(page, 'playground-dark')
})
