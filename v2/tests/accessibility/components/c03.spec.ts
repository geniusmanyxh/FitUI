import {
  disableAnimations,
  expectAccessible,
  test,
} from '../../../internal/testing/src/playwright/index'

// C03 画廊侧无障碍：整页扫描（含 C03 分片），明暗两套均须零 serious/critical 违规。
// Lead 集成修正：整页含 C08 静态通知的 240ms 入场动画，axe 中途采样会误报对比度，
// 统一关动画后再扫描（c06 spec 先例）。
test.use({ baseURL: 'http://localhost:' + (process.env.FIT_GALLERY_TEST_PORT ?? 5310) })

test('C03 亮色无 serious/critical 无障碍违规', async ({ page }) => {
  await page.goto('/?theme=light')
  await disableAnimations(page)
  await expectAccessible(page)
})

test('C03 暗色无 serious/critical 无障碍违规', async ({ page }) => {
  await page.goto('/?theme=dark')
  await disableAnimations(page)
  await expectAccessible(page)
})
