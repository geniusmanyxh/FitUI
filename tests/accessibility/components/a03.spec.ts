import {
  disableAnimations,
  expect,
  expectAccessible,
  test,
} from '../../../internal/testing/src/playwright/index'

// A03 无障碍验收：playground 各示例明暗两主题 axe 零 serious/critical 违规，
// 以及 BubbleList live region（role=log + aria-live）语义。
const demos = [
  ['bubble-list/basic', 'bubble-list-basic'],
  ['bubble-list/follow', 'bubble-list-follow'],
  ['bubble-list/history', 'bubble-list-history'],
  ['bubble-list/batch', 'bubble-list-batch'],
  ['chat/basic', 'chat-basic'],
  ['chat/full-chat', 'full-chat'],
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

test('BubbleList live region 语义：role=log + aria-live=polite + 键盘可达', async ({ page }) => {
  await page.goto('/demo/ai/bubble-list/follow?theme=light')
  const log = page.getByTestId('bubble-list-follow').getByRole('log')
  await expect(log).toHaveAttribute('aria-live', 'polite')
  await expect(log).toHaveAttribute('aria-label', '跟随消息列表')
  await expect(log).toHaveAttribute('tabindex', '0')
  // 暂停后出现「新消息」按钮：可聚焦可点击（键盘可达）
  await log.evaluate((el) => {
    el.scrollTop = 0
  })
  await page.getByTestId('bubble-list-add').click()
  const newBtn = page.getByRole('button', { name: '新消息' })
  await expect(newBtn).toBeVisible()
  await newBtn.focus()
  await expect(newBtn).toBeFocused()
  await expectAccessible(page)
})

test('BubbleList 历史加载区可访问语义：加载按钮、loading 状态与失败重试', async ({ page }) => {
  await page.goto('/demo/ai/bubble-list/history?theme=light')
  const panel = page.getByTestId('bubble-list-history')
  const log = panel.getByRole('log')
  await expect(log).toHaveAttribute('aria-live', 'polite')
  await expect(log).toHaveAttribute('aria-label', '历史加载消息列表')
  await expect(log).toHaveAttribute('tabindex', '0')
  const loadBtn = panel.getByRole('button', { name: '加载更早消息' })
  await expect(loadBtn).toHaveCount(1)
  // 模拟失败后滚到顶部触发：loading status 与失败 alert/重试按钮
  await page.getByTestId('bubble-list-history-fail').click()
  await log.evaluate((el) => {
    el.scrollTop = 0
  })
  const loading = panel.locator('.fit-ai-bubble-list__history-loading')
  await expect(loading).toHaveAttribute('role', 'status')
  await expect(loading).toHaveText('正在加载历史消息…')
  await expect(panel.locator('.fit-ai-bubble-list__history')).toHaveAttribute('aria-busy', 'true')
  const alert = panel.locator('.fit-ai-bubble-list__history-error')
  await expect(alert).toHaveText('历史消息加载失败', { timeout: 5_000 })
  await expect(alert).toHaveAttribute('role', 'alert')
  const retry = panel.getByRole('button', { name: '重试加载历史消息' })
  await expect(retry).toBeVisible()
  await retry.focus()
  await expect(retry).toBeFocused()
  await expectAccessible(page)
})

// 画廊侧（含 BubbleList/Chat 展示矩阵）：baseURL 覆盖为 component-gallery 宿主。
test.describe('画廊 A03 分片', () => {
  test.use({ baseURL: 'http://localhost:' + (process.env.FIT_GALLERY_TEST_PORT ?? 5310) })

  for (const theme of ['light', 'dark'] as const) {
    test(`画廊 ${theme} 无 serious/critical 无障碍违规`, async ({ page }) => {
      await page.goto(`/?theme=${theme}`)
      await disableAnimations(page)
      await expect(page.getByTestId('gallery-a03')).toBeVisible()
      await expectAccessible(page)
    })
  }
})
