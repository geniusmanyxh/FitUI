import {
  disableAnimations,
  expect,
  expectAccessible,
  test,
} from '../../../internal/testing/src/playwright/index'

// B04 无障碍验收：playground 各示例明暗两主题 axe 零 serious/critical 违规。
const demos = [
  ['upload/basic', 'upload-basic-example'],
  ['upload/features', 'upload-features'],
  ['upload/states', 'upload-states'],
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
    test(`Upload 表单错误态 ${theme} 无障碍违规为零`, async ({ page }) => {
      await page.goto(`/demo/core/upload/states?theme=${theme}`)
      await disableAnimations(page)
      await page.getByTestId('upload-form-submit').click()
      await expect(page.locator('.fit-form-item__error')).toBeVisible()
      await expectAccessible(page)
    })

    test(`Upload 拒绝提示态 ${theme} 无障碍违规为零`, async ({ page }) => {
      await page.goto(`/demo/core/upload/features?theme=${theme}`)
      await disableAnimations(page)
      await page
        .getByTestId('upload-features-drag')
        .locator('.fit-upload__input')
        .setInputFiles({
          name: 'bad.txt',
          mimeType: 'text/plain',
          buffer: Buffer.from('bad'),
        })
      await expect(page.getByTestId('upload-features-rejected')).toBeVisible()
      await expectAccessible(page)
    })
  }
})
