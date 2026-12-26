import {
  disableAnimations,
  expect,
  expectAccessible,
  test,
} from '../../../internal/testing/src/playwright/index'

// C08 无障碍验收：playground 各示例明暗两主题 axe 零 serious/critical 违规。
const demos = [
  ['alert/basic', 'alert-main'],
  ['alert/custom', 'alert-custom-icon'],
  ['message/basic', 'msg-open'],
  ['message/options', 'msg-persistent'],
  ['notification/basic', 'notify-open'],
  ['notification/position', 'notify-top-right'],
] as const

for (const theme of ['light', 'dark'] as const) {
  for (const [demo, testid] of demos) {
    test(`${demo} ${theme} 无 serious/critical 无障碍违规`, async ({ page }) => {
      await page.goto(`/demo/core/${demo}?theme=${theme}`)
      await expect(page.getByTestId(testid)).toBeVisible()
      await expectAccessible(page)
    })
  }
}

// 动态入队用例：禁用入场动画（组件尊重 prefers-reduced-motion），
// 避免 axe 在 240ms 入场动画中途采样混合色对比度导致误报（评审 Minor-2）。
test.describe('动态入队', () => {
  test.use({ reducedMotion: 'reduce' })

  test('消息入队后（role=alert 渲染到宿主）无障碍违规为零', async ({ page }) => {
    await page.goto('/demo/core/message/basic?theme=light')
    await page.getByTestId('msg-open').click()
    await expect(page.locator('.fit-message-host .fit-message')).toBeVisible()
    await expectAccessible(page)
  })

  test('通知入队后（aria-live 象限容器）无障碍违规为零', async ({ page }) => {
    await page.goto('/demo/core/notification/basic?theme=dark')
    await page.getByTestId('notify-open').click()
    await expect(page.locator('.fit-notification-host .fit-notification')).toBeVisible()
    await expectAccessible(page)
  })
})

// 画廊侧（含 Alert 矩阵与消息/通知静态展示态）：baseURL 覆盖为 component-gallery 宿主。
test.describe('画廊 C08 分片', () => {
  test.use({ baseURL: 'http://localhost:' + (process.env.FIT_GALLERY_TEST_PORT ?? 5310) })

  for (const theme of ['light', 'dark'] as const) {
    test(`画廊 ${theme} 无 serious/critical 无障碍违规`, async ({ page }) => {
      await page.goto(`/?theme=${theme}`)
      await disableAnimations(page)
      await expect(page.getByTestId('gallery-c08')).toBeVisible()
      await expectAccessible(page)
    })
  }
})
