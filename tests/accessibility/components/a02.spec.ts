import {
  disableAnimations,
  expect,
  expectAccessible,
  test,
} from '../../../internal/testing/src/playwright/index'

// A02 无障碍验收：playground 各示例明暗两主题 axe 零 serious/critical 违规。
const demos = [
  ['sender/basic', 'sender-basic'],
  ['sender/conversation', 'sender-conversation'],
  ['prompts/basic', 'prompts-basic'],
  ['prompts/groups', 'prompts-groups'],
] as const

for (const theme of ['light', 'dark'] as const) {
  for (const [demo, testid] of demos) {
    test(`${demo} ${theme} 无 serious/critical 无障碍违规`, async ({ page }) => {
      await page.goto(`/demo/ai/${demo}?theme=${theme}`)
      await expect(page.getByTestId(testid)).toBeVisible()
      await expectAccessible(page)
    })
  }
}

test('Sender 生成态（停止按钮 + role=status 播报）无障碍违规为零', async ({ page }) => {
  await page.goto('/demo/ai/sender/conversation?theme=light')
  const target = page.getByTestId('sender-conversation')
  await target.locator('textarea').fill('你好')
  await target.locator('textarea').press('Enter')
  await expect(target.getByRole('button', { name: '停止生成' })).toBeVisible()
  await expectAccessible(page)
})

// 画廊侧（含 Sender/Prompts 展示矩阵）：baseURL 覆盖为 component-gallery 宿主。
test.describe('画廊 A02 分片', () => {
  test.use({ baseURL: 'http://localhost:' + (process.env.FIT_GALLERY_TEST_PORT ?? 5310) })

  for (const theme of ['light', 'dark'] as const) {
    test(`画廊 ${theme} 无 serious/critical 无障碍违规`, async ({ page }) => {
      await page.goto(`/?theme=${theme}`)
      await disableAnimations(page)
      await expect(page.getByTestId('gallery-a02')).toBeVisible()
      await expectAccessible(page)
    })
  }
})
