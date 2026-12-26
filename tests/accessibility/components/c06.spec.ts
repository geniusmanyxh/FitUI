import {
  disableAnimations,
  expect,
  expectAccessible,
  test,
} from '../../../internal/testing/src/playwright/index'

// C06 无障碍验收：playground 各示例明暗两主题 axe 零 serious/critical 违规，
// 另覆盖 Dialog/Drawer 打开态（role=dialog + aria-modal）与嵌套暗色浮层打开态。
// 每次 goto 后关闭动画：避免 axe 在浮层入场动画（opacity<1）中途扫描导致对比度误报。
const demos = [
  ['dialog/basic', 'dlg-basic-open'],
  ['dialog/nested', 'dlg-nested-open'],
  ['dialog/custom', 'dlg-custom-open'],
  ['drawer/basic', 'drw-basic-open'],
  ['drawer/directions', 'drw-dir-open-left'],
  ['loading/basic', 'ld-basic-spin'],
  ['loading/directive', 'ld-dir-box'],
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

  test(`Dialog 打开态 ${theme}（aria-modal）无障碍违规为零`, async ({ page }) => {
    await page.goto(`/demo/core/dialog/basic?theme=${theme}`)
    await disableAnimations(page)
    await page.getByTestId('dlg-basic-open').click()
    await expect(page.getByTestId('dlg-basic').locator('.fit-dialog__panel')).toBeVisible()
    await expectAccessible(page)
  })

  test(`Drawer 打开态 ${theme}（aria-modal）无障碍违规为零`, async ({ page }) => {
    await page.goto(`/demo/core/drawer/basic?theme=${theme}`)
    await disableAnimations(page)
    await page.getByTestId('drw-basic-open').click()
    await expect(page.getByTestId('drw-basic').locator('.fit-drawer__panel')).toBeVisible()
    await expectAccessible(page)
  })
}

test('嵌套暗色浮层打开态（三层叠加）无障碍违规为零', async ({ page }) => {
  await page.goto('/demo/core/dialog/nested?theme=light')
  await disableAnimations(page)
  await page.getByTestId('dlg-nested-open').click()
  await page.getByTestId('dlg-nested-drawer-open').click()
  await page.getByTestId('dlg-nested-inner-open').click()
  const inner = page.getByTestId('dlg-nested-inner')
  await expect(inner).toBeVisible()
  await expect(inner).toHaveAttribute('data-fit-theme', 'dark')
  await expectAccessible(page)
})

// 画廊侧（Dialog/Drawer 内联打开态 + Loading 双形态）：baseURL 覆盖为 component-gallery 宿主。
test.describe('画廊 C06 分片', () => {
  test.use({ baseURL: 'http://localhost:' + (process.env.FIT_GALLERY_TEST_PORT ?? 5310) })

  for (const theme of ['light', 'dark'] as const) {
    test(`画廊 ${theme} 无 serious/critical 无障碍违规`, async ({ page }) => {
      await page.goto(`/?theme=${theme}`)
      await disableAnimations(page)
      await expect(page.getByTestId('gallery-c06')).toBeVisible()
      await expectAccessible(page)
    })
  }
})
