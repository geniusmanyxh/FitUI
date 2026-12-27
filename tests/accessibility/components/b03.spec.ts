import {
  disableAnimations,
  expect,
  expectAccessible,
  test,
} from '../../../internal/testing/src/playwright/index'

// B03 无障碍验收：playground 各示例明暗两主题 axe 零 serious/critical 违规。
const demos = [
  ['time-picker/basic', 'time-picker-basic-example'],
  ['time-picker/features', 'time-picker-features'],
  ['time-picker/states', 'time-picker-states'],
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
    test(`TimePicker 三列浮层展开态 ${theme} 无障碍违规为零`, async ({ page }) => {
      await page.goto(`/demo/core/time-picker/basic?theme=${theme}`)
      await disableAnimations(page)
      await page.getByTestId('time-picker-basic').locator('.fit-time-picker__trigger').click()
      await expect(page.locator('.fit-time-picker__panel:visible')).toBeVisible()
      await expectAccessible(page)
    })

    test(`TimePicker 步长浮层展开态 ${theme} 无障碍违规为零`, async ({ page }) => {
      await page.goto(`/demo/core/time-picker/features?theme=${theme}`)
      await disableAnimations(page)
      await page.getByTestId('time-picker-stepped').locator('.fit-time-picker__trigger').click()
      await expect(page.locator('.fit-time-picker__panel:visible')).toBeVisible()
      await expectAccessible(page)
    })
  }

  test('TimePicker 表单错误态无障碍违规为零', async ({ page }) => {
    await page.goto('/demo/core/time-picker/states?theme=light')
    await page.getByTestId('time-picker-form-validate').click()
    await expect(page.locator('.fit-form-item__error')).toBeVisible()
    await expectAccessible(page)
  })
})
