import {
  disableAnimations,
  expect,
  expectAccessible,
  test,
} from '../../../internal/testing/src/playwright/index'

// C09 无障碍验收：playground 各示例明暗两主题 axe 零 serious/critical 违规
//（table scope/aria-sort、选择列 checkbox 语义、pagination nav/aria-current）。
const demos = [
  ['table/basic', 'table-basic'],
  ['table/selection', 'table-selection-multi'],
  ['table/advanced', 'table-advanced-sort'],
  ['table/composition', 'table-composition'],
  ['pagination/basic', 'pagination-basic'],
  ['pagination/full', 'pagination-full'],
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

// 画廊侧（含排序/选择半选/合并/空态/加载与分页矩阵）：baseURL 覆盖为 component-gallery 宿主。
test.describe('画廊 C09 分片', () => {
  test.use({ baseURL: 'http://localhost:' + (process.env.FIT_GALLERY_TEST_PORT ?? 5310) })

  for (const theme of ['light', 'dark'] as const) {
    test(`画廊 ${theme} 无 serious/critical 无障碍违规`, async ({ page }) => {
      await page.goto(`/?theme=${theme}`)
      await disableAnimations(page)
      await expect(page.getByTestId('gallery-c09')).toBeVisible()
      await expectAccessible(page)
    })
  }
})
