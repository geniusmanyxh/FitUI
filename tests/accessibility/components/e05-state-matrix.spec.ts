import {
  disableAnimations,
  expect,
  expectAccessible,
  test,
} from '../../../internal/testing/src/playwright/index'

// E05 状态矩阵无障碍验收：基础组件与 AI 组件状态矩阵示例页明暗两主题 axe 零 serious/critical。
// 矩阵页含常驻浮层（dialog/drawer/tooltip/popover/message/notification），
// 用 reducedMotion 关闭入场动画避免 axe 采样半透明中间帧（c08 先例）。
test.use({ reducedMotion: 'reduce' })

const pages = [
  ['core/config-provider/state-matrix', 'state-matrix'],
  ['ai/chat/state-matrix', 'ai-state-matrix'],
] as const

for (const theme of ['light', 'dark'] as const) {
  for (const [demo, testid] of pages) {
    test(`${demo} ${theme} 无 serious/critical 无障碍违规`, async ({ page }) => {
      await page.goto(`/demo/${demo}?theme=${theme}`)
      await expect(page.getByTestId(testid)).toBeVisible()
      await disableAnimations(page)
      await expectAccessible(page)
    })
  }
}
