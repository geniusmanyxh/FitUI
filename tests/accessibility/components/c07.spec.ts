import {
  disableAnimations,
  expect,
  expectAccessible,
  test,
} from '../../../internal/testing/src/playwright/index'

// C07 无障碍验收：playground 各示例明暗两主题 axe 零 serious/critical 违规，
// 另覆盖 Tooltip/Popover/Dropdown 打开态（role=tooltip/dialog/menu）与嵌套暗色浮层打开态。
// 每次 goto 后关闭动画：避免 axe 在浮层入场动画中途扫描导致对比度误报。
const demos = [
  ['tooltip/basic', 'tip-basic-trigger'],
  ['tooltip/placement', 'tip-pl-top-trigger'],
  ['tooltip/edge', 'tip-edge-top-trigger'],
  ['popover/basic', 'pov-basic-trigger'],
  ['popover/trigger', 'pov-hover-trigger'],
  ['popover/nested', 'pov-outer-trigger'],
  ['dropdown/basic', 'dd-basic-trigger'],
  ['dropdown/keyboard', 'dd-keyboard-trigger'],
  ['dropdown/hover', 'dd-hover-trigger'],
] as const

for (const theme of ['light', 'dark'] as const) {
  for (const [demo, testid] of demos) {
    test(`${demo} ${theme} 无 serious/critical 无障碍违规`, async ({ page }) => {
      await page.goto(`/demo/core/${demo}?theme=${theme}`)
      await disableAnimations(page)
      await expect(page.getByTestId(testid)).toBeVisible()
      await expectAccessible(page)
    })
  }

  test(`Tooltip 打开态 ${theme}（role=tooltip + aria-describedby）无障碍违规为零`, async ({
    page,
  }) => {
    await page.goto(`/demo/core/tooltip/basic?theme=${theme}`)
    await disableAnimations(page)
    await page.getByTestId('tip-basic-trigger').hover()
    await expect(page.getByRole('tooltip')).toBeVisible()
    await expectAccessible(page)
  })

  test(`Popover 打开态 ${theme}（role=dialog + aria-labelledby）无障碍违规为零`, async ({
    page,
  }) => {
    await page.goto(`/demo/core/popover/basic?theme=${theme}`)
    await disableAnimations(page)
    await page.getByTestId('pov-basic-trigger').click()
    await expect(page.locator('.fit-popover:visible')).toBeVisible()
    await expectAccessible(page)
  })

  test(`Dropdown 打开态 ${theme}（role=menu/menuitem）无障碍违规为零`, async ({ page }) => {
    await page.goto(`/demo/core/dropdown/basic?theme=${theme}`)
    await disableAnimations(page)
    await page.getByTestId('dd-basic-trigger').click()
    await expect(page.locator('.fit-dropdown__menu:visible')).toBeVisible()
    await expectAccessible(page)
  })
}

test('嵌套暗色 Popover 打开态（两层叠加）无障碍违规为零', async ({ page }) => {
  await page.goto('/demo/core/popover/nested?theme=light')
  await disableAnimations(page)
  await page.getByTestId('pov-outer-trigger').click()
  await page.getByTestId('pov-inner-trigger').click()
  const inner = page.locator('.fit-popover:visible').filter({ hasText: '嵌套弹层' })
  await expect(inner).toBeVisible()
  await expect(inner).toHaveAttribute('data-fit-theme', 'dark')
  await expectAccessible(page)
})

// 画廊侧（Tooltip 方位矩阵 + Popover/Dropdown 内联打开态）：baseURL 覆盖为 component-gallery 宿主。
test.describe('画廊 C07 分片', () => {
  test.use({ baseURL: 'http://localhost:' + (process.env.FIT_GALLERY_TEST_PORT ?? 5310) })

  for (const theme of ['light', 'dark'] as const) {
    test(`画廊 ${theme} 无 serious/critical 无障碍违规`, async ({ page }) => {
      await page.goto(`/?theme=${theme}`)
      await disableAnimations(page)
      await expect(page.getByTestId('gallery-c07')).toBeVisible()
      await expectAccessible(page)
    })
  }
})
