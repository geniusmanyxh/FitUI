import {
  disableAnimations,
  expect,
  expectAccessible,
  test,
} from '../../../internal/testing/src/playwright/index'

// B06 无障碍验收：playground 各示例明暗两主题 axe 零 serious/critical 违规。
const demos = [
  ['grid/basic', 'grid-basic-example'],
  ['grid/features', 'grid-features'],
  ['grid/states', 'grid-states'],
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

test.describe('动态交互态', () => {
  for (const theme of ['light', 'dark'] as const) {
    test(`Grid 条件渲染隐藏中间项 ${theme} 无障碍违规为零`, async ({ page }) => {
      await page.goto(`/demo/core/grid/states?theme=${theme}`)
      await disableAnimations(page)
      await page.getByTestId('grid-states-toggle').click()
      await expect(page.getByTestId('grid-states-conditional-state')).toHaveText('隐藏中间项')
      await expectAccessible(page)
    })
  }
})
