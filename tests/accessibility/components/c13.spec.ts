import {
  disableAnimations,
  expect,
  expectAccessible,
  test,
} from '../../../internal/testing/src/playwright/index'

// C13 无障碍验收：playground 新示例明暗两主题 axe 零 serious/critical 违规
//（嵌套/数组错误提示、动态规则星号、关联校验、异步竞态、Dialog/Drawer 内表单、readonly）。
const demos = [
  ['form/nested', 'form-nested'],
  ['form/array', 'form-array'],
  ['form/dynamic-rules', 'form-dynamic-rules'],
  ['form/dependencies', 'form-dependencies'],
  ['form/async-race', 'form-async-race'],
  ['form/dialog-form', 'form-dialog-example'],
  ['form/drawer-form', 'form-drawer-example'],
  ['form/readonly', 'form-readonly-example'],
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

// 动态交互态：校验错误、浮层打开、只读切换后再次采样。
test.describe('动态交互态', () => {
  test('嵌套字段校验错误态无障碍违规为零', async ({ page }) => {
    await page.goto('/demo/core/form/nested?theme=light')
    await page.getByTestId('form-nested-city').locator('input').fill('')
    await page.getByTestId('form-nested-submit').click()
    await expect(page.locator('.fit-form-item__error').first()).toBeVisible()
    await expectAccessible(page)
  })

  test('数组字段校验错误态无障碍违规为零', async ({ page }) => {
    await page.goto('/demo/core/form/array?theme=light')
    await page.getByTestId('form-array-remove-0').click()
    await page.getByTestId('form-array-remove-0').click()
    await page.getByTestId('form-array-submit').click()
    await expect(page.locator('.fit-form-item__error').first()).toBeVisible()
    await expectAccessible(page)
  })

  test('动态规则开启通知并校验失败态无障碍违规为零', async ({ page }) => {
    await page.goto('/demo/core/form/dynamic-rules?theme=dark')
    await page.getByTestId('form-dynamic-notify').click()
    await page.getByTestId('form-dynamic-submit').click()
    await expect(page.locator('.fit-form-item__error').first()).toBeVisible()
    await expectAccessible(page)
  })

  test('关联校验不一致错误态无障碍违规为零', async ({ page }) => {
    await page.goto('/demo/core/form/dependencies?theme=light')
    await page.getByTestId('form-dependencies-password').locator('input').fill('abc')
    await page.getByTestId('form-dependencies-confirm').locator('input').fill('xyz')
    await expect(page.locator('.fit-form-item__error').first()).toBeVisible()
    await expectAccessible(page)
  })

  test('异步竞态失败态无障碍违规为零', async ({ page }) => {
    await page.goto('/demo/core/form/async-race?theme=light')
    await page.getByTestId('form-async-race-username').locator('input').fill('taken')
    await expect(page.locator('.fit-form-item__error').first()).toBeVisible({ timeout: 2000 })
    await expectAccessible(page)
  })

  test('Dialog 打开并校验失败态无障碍违规为零', async ({ page }) => {
    await page.goto('/demo/core/form/dialog-form?theme=light')
    await page.getByTestId('form-dialog-open').click()
    const dialog = page.locator('.fit-dialog')
    await expect(dialog).toBeVisible()
    await dialog.getByTestId('form-dialog-field-name').locator('input').fill('')
    await dialog.getByTestId('form-dialog-submit').click()
    await expect(dialog.locator('.fit-form-item__error').first()).toBeVisible()
    await expectAccessible(page)
  })

  test('Drawer 打开并校验失败态无障碍违规为零', async ({ page }) => {
    await page.goto('/demo/core/form/drawer-form?theme=dark')
    await page.getByTestId('form-drawer-open').click()
    const drawer = page.locator('.fit-drawer')
    await expect(drawer).toBeVisible()
    await drawer.getByTestId('form-drawer-field-name').locator('input').fill('')
    await drawer.getByTestId('form-drawer-submit').click()
    await expect(drawer.locator('.fit-form-item__error').first()).toBeVisible()
    await expectAccessible(page)
  })

  test('readonly 切换为可编辑态无障碍违规为零', async ({ page }) => {
    await page.goto('/demo/core/form/readonly?theme=dark')
    await page.getByTestId('form-readonly-toggle').click()
    await expect(page.getByTestId('form-readonly-state')).toHaveText('可编辑模式')
    await expectAccessible(page)
  })
})

// 画廊侧（C04 分片既有 Form 矩阵）：baseURL 覆盖为 component-gallery 宿主。
test.describe('画廊 C13 回归', () => {
  test.use({ baseURL: 'http://localhost:' + (process.env.FIT_GALLERY_TEST_PORT ?? 5310) })

  for (const theme of ['light', 'dark'] as const) {
    test(`画廊 ${theme} 无 serious/critical 无障碍违规`, async ({ page }) => {
      await page.goto(`/?theme=${theme}`)
      await disableAnimations(page)
      await expect(page.getByTestId('gallery-c04')).toBeVisible()
      await expectAccessible(page)
    })
  }
})
