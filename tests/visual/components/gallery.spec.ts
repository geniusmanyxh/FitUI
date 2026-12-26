import {
  expect,
  expectVisualBaseline,
  stabilizeForVisual,
  test,
} from '../../../internal/testing/src/playwright/index'

// 画廊侧 spec：baseURL 覆盖为 component-gallery 宿主（ADR-003 第 4/5 节）。
// 主题经 URL ?theme= 初始化（画廊根节点 data-fit-theme），stabilize 同步 html 属性保持一致。
test.use({ baseURL: 'http://localhost:' + (process.env.FIT_GALLERY_TEST_PORT ?? 5310) })

test('画廊亮色基准', async ({ page }) => {
  await page.goto('/?theme=light')
  await expect(page.getByRole('heading', { name: 'FitUI 组件画廊' })).toBeVisible()
  await stabilizeForVisual(page, 'light')
  await expectVisualBaseline(page, 'gallery-light')
})

test('画廊暗色基准', async ({ page }) => {
  await page.goto('/?theme=dark')
  await expect(page.getByRole('heading', { name: 'FitUI 组件画廊' })).toBeVisible()
  await stabilizeForVisual(page, 'dark')
  await expectVisualBaseline(page, 'gallery-dark')
})
