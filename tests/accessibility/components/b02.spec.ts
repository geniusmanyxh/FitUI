import {
  disableAnimations,
  expect,
  expectAccessible,
  test,
} from '../../../internal/testing/src/playwright/index'

// B02 无障碍验收：playground 各示例明暗两主题 axe 零 serious/critical 违规。
const demos = [
  ['date-range-picker/basic', 'date-range-picker-basic-example'],
  ['date-range-picker/features', 'date-range-picker-features'],
  ['date-range-picker/states', 'date-range-picker-states'],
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
    test(`DateRangePicker 双面板展开态 ${theme} 无障碍违规为零`, async ({ page }) => {
      await page.goto(`/demo/core/date-range-picker/basic?theme=${theme}`)
      await disableAnimations(page)
      await page
        .getByTestId('date-range-picker-basic')
        .locator('.fit-date-range-picker__trigger')
        .click()
      await expect(page.locator('.fit-date-range-picker__panel:visible')).toBeVisible()
      await expectAccessible(page)
    })

    test(`DateRangePicker 快捷范围展开态 ${theme} 无障碍违规为零`, async ({ page }) => {
      await page.goto(`/demo/core/date-range-picker/features?theme=${theme}`)
      await disableAnimations(page)
      await page
        .getByTestId('date-range-picker-presets')
        .locator('.fit-date-range-picker__trigger')
        .click()
      await expect(page.locator('.fit-date-range-picker__panel:visible')).toBeVisible()
      await expectAccessible(page)
    })

    test(`DateRangePicker 草稿选择态 ${theme} 无障碍违规为零`, async ({ page }) => {
      await page.goto(`/demo/core/date-range-picker/basic?theme=${theme}`)
      await disableAnimations(page)
      await page
        .getByTestId('date-range-picker-basic')
        .locator('.fit-date-range-picker__trigger')
        .click()
      const panel = page.locator('.fit-date-range-picker__panel:visible')
      await expect(panel).toBeVisible()
      await panel
        .locator('.fit-date-range-picker__day[data-date="2026-12-10"]:not(.is-outside)')
        .click()
      await expect(
        panel.locator('.fit-date-range-picker__day[data-date="2026-12-10"]:not(.is-outside)'),
      ).toHaveClass(/is-range-start/)
      await expectAccessible(page)
    })
  }

  test('DateRangePicker 表单错误态无障碍违规为零', async ({ page }) => {
    await page.goto('/demo/core/date-range-picker/states?theme=light')
    await page.getByTestId('date-range-picker-form-validate').click()
    await expect(page.locator('.fit-form-item__error')).toBeVisible()
    await expectAccessible(page)
  })
})
