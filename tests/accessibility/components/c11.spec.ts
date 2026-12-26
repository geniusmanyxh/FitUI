import {
  disableAnimations,
  expect,
  expectAccessible,
  test,
} from '../../../internal/testing/src/playwright/index'

// C11 无障碍验收：playground 各示例明暗两主题 axe 零 serious/critical 违规。
const demos = [
  ['select/basic', 'select-basic'],
  ['select/multiple', 'select-multiple'],
  ['select/filterable', 'select-filterable'],
  ['select/form', 'select-form'],
  ['code-block/basic', 'code-basic'],
  ['code-block/languages', 'code-ts'],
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

// 动态交互态：Select 浮层展开（listbox/option/aria-activedescendant 接线后）再采样。
test.describe('动态交互态', () => {
  for (const theme of ['light', 'dark'] as const) {
    test(`Select 单选展开态 ${theme} 无障碍违规为零`, async ({ page }) => {
      await page.goto(`/demo/core/select/basic?theme=${theme}`)
      const combobox = page.getByTestId('select-basic').getByRole('combobox')
      await combobox.click()
      await expect(page.getByRole('listbox')).toBeVisible()
      await expect(combobox).toHaveAttribute('aria-expanded', 'true')
      await expectAccessible(page)
    })
  }

  test('Select 搜索过滤态（IME 提交后）无障碍违规为零', async ({ page }) => {
    await page.goto('/demo/core/select/filterable?theme=light')
    const input = page.getByTestId('select-filterable').getByRole('combobox')
    await input.click()
    await input.fill('上')
    await expect(page.getByRole('option')).toHaveCount(1)
    await expectAccessible(page)
  })

  test('Select 表单错误态（aria-invalid/describedby 接线后）无障碍违规为零', async ({ page }) => {
    await page.goto('/demo/core/select/form?theme=dark')
    const combobox = page.getByTestId('select-form-city').getByRole('combobox')
    await combobox.click()
    await page.getByRole('option', { name: '北京' }).click()
    await page.getByTestId('select-form-city').hover()
    await page.getByRole('button', { name: '清空' }).click()
    await expect(page.locator('.fit-form-item__error')).toBeVisible()
    await expectAccessible(page)
  })
})

// 画廊侧（Select 单多选/过滤 × 尺寸 + CodeBlock 多语言）：baseURL 覆盖为 component-gallery 宿主。
test.describe('画廊 C11 分片', () => {
  test.use({ baseURL: 'http://localhost:' + (process.env.FIT_GALLERY_TEST_PORT ?? 5310) })

  for (const theme of ['light', 'dark'] as const) {
    test(`画廊 ${theme} 无 serious/critical 无障碍违规`, async ({ page }) => {
      await page.goto(`/?theme=${theme}`)
      await disableAnimations(page)
      await expect(page.getByTestId('gallery-c11')).toBeVisible()
      await expectAccessible(page)
    })
  }
})
