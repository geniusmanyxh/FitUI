import {
  expect,
  stabilizeForVisual,
  test,
  VISUAL_MAX_DIFF_PIXEL_RATIO,
} from '../../../internal/testing/src/playwright/index'

// C14 FitSelect 增强视觉基准：playground 新示例（明暗两套）。
// 每个示例初始状态确定性摆拍（无定时器/浮层/滚动偏移）。
const demos = [
  ['remote', 'select-remote-example'],
  ['readonly', 'select-readonly-example'],
  ['virtual', 'select-virtual-example'],
  ['custom', 'select-custom-example'],
  ['tags', 'select-tags-example'],
] as const

for (const theme of ['light', 'dark'] as const) {
  for (const [demo, testid] of demos) {
    test(`C14 ${demo} ${theme} 基准`, async ({ page }) => {
      await page.goto(`/demo/core/select/${demo}?theme=${theme}`)
      const section = page.getByTestId(testid)
      await expect(section).toBeVisible()
      await stabilizeForVisual(page, theme)
      await expect(section).toHaveScreenshot(`c14-${demo}-${theme}.png`, {
        maxDiffPixelRatio: VISUAL_MAX_DIFF_PIXEL_RATIO,
      })
    })
  }
}
