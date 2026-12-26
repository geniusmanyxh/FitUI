import { expect, expectAccessible, test } from '../../../internal/testing/src/playwright/index'

// C04 无障碍验收：playground 各示例明暗两主题 axe 零 serious/critical 违规。
const demos = [
  ['checkbox/basic', 'cb-basic'],
  ['checkbox/group', 'cb-group'],
  ['checkbox/indeterminate', 'cb-check-all'],
  ['radio/basic', 'radio-free'],
  ['radio/group', 'radio-group'],
  ['switch/basic', 'sw-basic'],
  ['switch/features', 'sw-feat-loading'],
  ['form/basic', 'form-basic'],
  ['form/validate', 'form-validate'],
  ['form/async-validate', 'form-async'],
  ['form/reset', 'form-reset'],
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

test('表单错误态（role=alert 提示渲染后）无障碍违规为零', async ({ page }) => {
  await page.goto('/demo/core/form/validate?theme=light')
  await page.getByTestId('form-validate-submit').click()
  await expect(page.locator('.fit-form-item__error').first()).toBeVisible()
  await expectAccessible(page)
})

// 画廊侧（含错误态表单矩阵）：baseURL 覆盖为 component-gallery 宿主。
test.describe('画廊 C04 分片', () => {
  test.use({ baseURL: 'http://localhost:' + (process.env.FIT_GALLERY_TEST_PORT ?? 5310) })

  for (const theme of ['light', 'dark'] as const) {
    test(`画廊 ${theme} 无 serious/critical 无障碍违规`, async ({ page }) => {
      await page.goto(`/?theme=${theme}`)
      await expect(page.getByTestId('gallery-c04')).toBeVisible()
      await expectAccessible(page)
    })
  }
})
