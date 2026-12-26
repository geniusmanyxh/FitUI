import {
  disableAnimations,
  expect,
  expectAccessible,
  test,
} from '../../../internal/testing/src/playwright/index'

// C10 无障碍验收：playground 各示例明暗两主题 axe 零 serious/critical 违规。
const demos = [
  ['tabs/basic', 'tabs-basic'],
  ['tabs/card', 'tabs-card'],
  ['tabs/features', 'tabs-features'],
  ['menu/basic', 'menu-basic'],
  ['menu/horizontal', 'menu-horizontal'],
  ['menu/collapse', 'menu-collapse'],
  ['breadcrumb/basic', 'breadcrumb-basic'],
  ['breadcrumb/custom', 'breadcrumb-custom'],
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

// 动态交互态：子菜单下拉开启、lazy 面板激活后再采样。
test.describe('动态交互态', () => {
  test('Menu horizontal 子菜单下拉开启后无障碍违规为零', async ({ page }) => {
    await page.goto('/demo/core/menu/horizontal?theme=light')
    const menu = page.getByTestId('menu-horizontal')
    await menu.getByRole('button', { name: '文档' }).click()
    await expect(menu.locator('.fit-menu__submenu-list')).toBeVisible()
    await expectAccessible(page)
  })

  test('Tabs lazy 面板激活后（tabpanel 关联建立）无障碍违规为零', async ({ page }) => {
    await page.goto('/demo/core/tabs/basic?theme=dark')
    const reg = page.getByTestId('tabs-basic-reg')
    await reg.getByRole('tab', { name: '丙' }).click()
    await expect(reg.getByRole('tabpanel').filter({ hasText: '丙内容（懒渲染）' })).toBeVisible()
    await expectAccessible(page)
  })
})

// 画廊侧（Tabs 类型 × Menu 方向/折叠 × Breadcrumb）：baseURL 覆盖为 component-gallery 宿主。
test.describe('画廊 C10 分片', () => {
  test.use({ baseURL: 'http://localhost:' + (process.env.FIT_GALLERY_TEST_PORT ?? 5310) })

  for (const theme of ['light', 'dark'] as const) {
    test(`画廊 ${theme} 无 serious/critical 无障碍违规`, async ({ page }) => {
      await page.goto(`/?theme=${theme}`)
      await disableAnimations(page)
      await expect(page.getByTestId('gallery-c10')).toBeVisible()
      await expectAccessible(page)
    })
  }
})
