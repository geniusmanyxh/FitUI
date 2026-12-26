import {
  disableAnimations,
  expect,
  expectAccessible,
  test,
} from '../../../internal/testing/src/playwright/index'

// C05 无障碍验收：playground 各示例明暗两主题 axe 零 serious/critical 违规。
const demos = [
  ['input/basic', 'input-basic'],
  ['input/features', 'input-clearable'],
  ['input/form', 'input-form'],
  ['input-number/basic', 'in-basic'],
  ['input-number/form', 'in-form'],
  ['textarea/basic', 'ta-basic'],
  ['textarea/autosize', 'ta-autosize'],
  ['textarea/form', 'ta-form'],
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

test('输入表单错误态（role=alert 提示渲染后）无障碍违规为零', async ({ page }) => {
  await page.goto('/demo/core/input/form?theme=light')
  const name = page.getByTestId('input-form-name').locator('input')
  await name.focus()
  await name.blur()
  await expect(page.locator('.fit-form-item__error').first()).toBeVisible()
  await expectAccessible(page)
})

// 画廊侧（含错误态表单矩阵）：baseURL 覆盖为 component-gallery 宿主。
test.describe('画廊 C05 分片', () => {
  test.use({ baseURL: 'http://localhost:' + (process.env.FIT_GALLERY_TEST_PORT ?? 5310) })

  for (const theme of ['light', 'dark'] as const) {
    test(`画廊 ${theme} 无 serious/critical 无障碍违规`, async ({ page }) => {
      await page.goto(`/?theme=${theme}`)
      await disableAnimations(page)
      await expect(page.getByTestId('gallery-c05')).toBeVisible()
      await expectAccessible(page)
    })
  }
})
