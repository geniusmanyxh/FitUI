import {
  disableAnimations,
  expect,
  expectAccessible,
  test,
} from '../../../internal/testing/src/playwright/index'

// B01 无障碍验收：playground 各示例明暗两主题 axe 零 serious/critical 违规。
const demos = [
  ['date-picker/basic', 'date-picker-basic'],
  ['date-picker/features', 'date-picker-features'],
  ['date-picker/states', 'date-picker-states'],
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
    test(`DatePicker 日历展开态 ${theme} 无障碍违规为零`, async ({ page }) => {
      await page.goto(`/demo/core/date-picker/basic?theme=${theme}`)
      await disableAnimations(page)
      await page.getByTestId('date-picker-basic').locator('.fit-date-picker__trigger').click()
      await expect(page.locator('.fit-date-picker__panel:visible')).toBeVisible()
      await expectAccessible(page)
    })

    test(`DatePicker 快捷选择展开态 ${theme} 无障碍违规为零`, async ({ page }) => {
      await page.goto(`/demo/core/date-picker/features?theme=${theme}`)
      await disableAnimations(page)
      await page.getByTestId('date-picker-presets').locator('.fit-date-picker__trigger').click()
      await expect(page.locator('.fit-date-picker__panel:visible')).toBeVisible()
      await expectAccessible(page)
    })
  }

  test('DatePicker 表单错误态无障碍违规为零', async ({ page }) => {
    await page.goto('/demo/core/date-picker/states?theme=light')
    await page.getByTestId('date-picker-form-validate').click()
    await expect(page.locator('.fit-form-item__error')).toBeVisible()
    await expectAccessible(page)
  })
})
