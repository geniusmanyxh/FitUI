import {
  expect,
  stabilizeForVisual,
  test,
  VISUAL_MAX_DIFF_PIXEL_RATIO,
} from '../../../internal/testing/src/playwright/index'

// C12 FitTable 企业级能力视觉基准：playground 新示例（明暗两套）。
// 每个示例初始状态确定性摆拍（无定时器/浮层/滚动偏移）。
const demos = [
  ['remote-sort', 'table-remote-sort-example'],
  ['controlled-selection', 'table-controlled-selection-example'],
  ['fixed-columns', 'table-fixed-columns-example'],
  ['column-resize', 'table-column-resize-example'],
  ['tree', 'table-tree-example'],
  ['virtual', 'table-virtual-example'],
  ['expand', 'table-expand-example'],
  ['column-config', 'table-column-config-example'],
] as const

for (const theme of ['light', 'dark'] as const) {
  for (const [demo, testid] of demos) {
    test(`C12 ${demo} ${theme} 基准`, async ({ page }) => {
      await page.goto(`/demo/core/table/${demo}?theme=${theme}`)
      const section = page.getByTestId(testid)
      await expect(section).toBeVisible()
      await stabilizeForVisual(page, theme)
      await expect(section).toHaveScreenshot(`c12-${demo}-${theme}.png`, {
        maxDiffPixelRatio: VISUAL_MAX_DIFF_PIXEL_RATIO,
      })
    })
  }
}
