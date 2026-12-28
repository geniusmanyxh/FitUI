import {
  disableAnimations,
  expect,
  expectAccessible,
  test,
} from '../../../internal/testing/src/playwright/index'

// C14 无障碍验收：playground 新示例明暗两主题 axe 零 serious/critical 违规
//（远程搜索/loading/error/retry、readonly、虚拟滚动、自定义插槽、标签折叠）。
const demos = [
  ['select/remote', 'select-remote-example'],
  ['select/readonly', 'select-readonly-example'],
  ['select/virtual', 'select-virtual-example'],
  ['select/custom', 'select-custom-example'],
  ['select/tags', 'select-tags-example'],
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
  test('远程搜索 loading 态无障碍违规为零', async ({ page }) => {
    await page.goto('/demo/core/select/remote?theme=light')
    await disableAnimations(page)
    const input = page.getByTestId('select-remote').getByRole('combobox')
    await input.click()
    await input.fill('张')
    await expect(page.locator('.fit-select__loading')).toBeVisible()
    await expectAccessible(page)
  })

  test('远程搜索 error 态无障碍违规为零', async ({ page }) => {
    await page.goto('/demo/core/select/remote?theme=dark')
    await disableAnimations(page)
    const input = page.getByTestId('select-remote').getByRole('combobox')
    await input.click()
    await input.fill('error')
    await expect(page.locator('.fit-select__error-text')).toBeVisible()
    await expectAccessible(page)
  })

  test('远程搜索结果态无障碍违规为零', async ({ page }) => {
    await page.goto('/demo/core/select/remote?theme=light')
    await disableAnimations(page)
    const input = page.getByTestId('select-remote').getByRole('combobox')
    await input.click()
    await input.fill('张')
    await expect(page.getByRole('option', { name: '张三' })).toBeVisible()
    await expectAccessible(page)
  })

  test('只读聚焦态无障碍违规为零', async ({ page }) => {
    await page.goto('/demo/core/select/readonly?theme=light')
    await disableAnimations(page)
    await page.getByTestId('select-readonly-single').getByRole('combobox').focus()
    await expectAccessible(page)
  })

  test('只读切换为可编辑态无障碍违规为零', async ({ page }) => {
    await page.goto('/demo/core/select/readonly?theme=dark')
    await disableAnimations(page)
    await page.getByTestId('select-readonly-toggle').click()
    await expect(page.getByTestId('select-readonly-state')).toHaveText('可编辑模式')
    await expectAccessible(page)
  })

  test('虚拟滚动展开态无障碍违规为零', async ({ page }) => {
    await page.goto('/demo/core/select/virtual?theme=light')
    await disableAnimations(page)
    await page.getByTestId('select-virtual').getByRole('combobox').click()
    await expect(page.getByRole('listbox')).toBeVisible()
    await expect(page.getByRole('option')).toHaveCount(12)
    await expectAccessible(page)
  })

  test('自定义选项展开态无障碍违规为零', async ({ page }) => {
    await page.goto('/demo/core/select/custom?theme=dark')
    await disableAnimations(page)
    await page.getByTestId('select-custom-single').getByRole('combobox').click()
    await expect(page.getByRole('option')).toHaveCount(3)
    await expectAccessible(page)
  })

  test('自定义错误态无障碍违规为零', async ({ page }) => {
    await page.goto('/demo/core/select/custom?theme=light')
    await disableAnimations(page)
    await page.getByTestId('select-custom-error').getByRole('combobox').click()
    await expect(page.locator('.select-custom-example__error-text')).toBeVisible()
    await expectAccessible(page)
  })

  test('标签折叠移除后无障碍违规为零', async ({ page }) => {
    await page.goto('/demo/core/select/tags?theme=dark')
    await disableAnimations(page)
    await page
      .getByTestId('select-tags-collapsed')
      .getByRole('button', { name: '移除 北京' })
      .click()
    await expect(page.locator('.fit-select__tag--more')).toContainText('+1')
    await expectAccessible(page)
  })
})

// 画廊侧（C11 分片既有 Select 矩阵）：baseURL 覆盖为 component-gallery 宿主。
test.describe('画廊 C14 回归', () => {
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
