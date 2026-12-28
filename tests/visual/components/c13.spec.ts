import {
  expect,
  stabilizeForVisual,
  test,
  VISUAL_MAX_DIFF_PIXEL_RATIO,
} from '../../../internal/testing/src/playwright/index'

// C13 FitForm 表单能力增强视觉基准：playground 新示例（明暗两套）。
// 每个示例初始状态确定性摆拍（无定时器/浮层/滚动偏移）。
const demos = [
  ['nested', 'form-nested'],
  ['array', 'form-array'],
  ['dynamic-rules', 'form-dynamic-rules'],
  ['dependencies', 'form-dependencies'],
  ['async-race', 'form-async-race'],
  ['dialog-form', 'form-dialog-example'],
  ['drawer-form', 'form-drawer-example'],
  ['readonly', 'form-readonly-example'],
] as const

for (const theme of ['light', 'dark'] as const) {
  for (const [demo, testid] of demos) {
    test(`C13 ${demo} ${theme} 基准`, async ({ page }) => {
      await page.goto(`/demo/core/form/${demo}?theme=${theme}`)
      const section = page.getByTestId(testid)
      await expect(section).toBeVisible()
      await stabilizeForVisual(page, theme)
      await expect(section).toHaveScreenshot(`c13-${demo}-${theme}.png`, {
        maxDiffPixelRatio: VISUAL_MAX_DIFF_PIXEL_RATIO,
      })
    })
  }
}
