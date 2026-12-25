import {
  disableAnimations,
  expect,
  expectAccessible,
  test,
} from '../../../internal/testing/src/playwright/index'

// A01 无障碍验收：playground 各示例明暗两主题 axe 零 serious/critical 违规
// （气泡列表语义/头像可访问名/状态 live region/代码块可聚焦命名）。
const demos = [
  ['markdown/basic', 'markdown-basic'],
  ['markdown/code', 'markdown-code'],
  ['markdown/security', 'markdown-security'],
  ['bubble/roles', 'bubble-roles'],
  ['bubble/slots', 'bubble-slots'],
] as const

for (const theme of ['light', 'dark'] as const) {
  for (const [demo, testid] of demos) {
    test(`${demo} ${theme} 无 serious/critical 无障碍违规`, async ({ page }) => {
      await page.goto(`/demo/ai/${demo}?theme=${theme}`)
      await expect(page.getByTestId(testid)).toBeVisible()
      if (demo === 'markdown/code') {
        // 等待异步高亮完成再采样（高亮 token 对比度纳入检查）
        await expect(
          page.getByTestId(testid).locator('.fit-ai-markdown__token--keyword').first(),
        ).toBeVisible()
      }
      await expectAccessible(page)
    })
  }
}

// 动态交互态：流式完成后（光标/状态消失）与失败态再采样。
test.describe('动态交互态', () => {
  test('Bubble 流式完成态 light 无障碍违规为零', async ({ page }) => {
    await page.goto('/demo/ai/bubble/streaming?theme=light')
    await page.getByTestId('bubble-streaming-start').click()
    const bubble = page.getByTestId('bubble-streaming')
    await expect(bubble).toHaveClass(/is-completed/, { timeout: 20000 })
    await expectAccessible(page)
  })

  test('Bubble 失败态 dark 无障碍违规为零', async ({ page }) => {
    await page.goto('/demo/ai/bubble/streaming?theme=dark')
    await page.getByTestId('bubble-streaming-error').click()
    await expect(page.getByTestId('bubble-streaming')).toHaveClass(/is-error/, { timeout: 20000 })
    await expectAccessible(page)
  })
})

// 画廊侧（AiBubble 角色 × 状态 + AiMarkdown 排版/高亮）：baseURL 覆盖为 component-gallery 宿主。
test.describe('画廊 A01 分片', () => {
  test.use({ baseURL: 'http://localhost:' + (process.env.FIT_GALLERY_TEST_PORT ?? 5310) })

  for (const theme of ['light', 'dark'] as const) {
    test(`画廊 ${theme} 无 serious/critical 无障碍违规`, async ({ page }) => {
      await page.goto(`/?theme=${theme}`)
      await disableAnimations(page)
      await expect(page.getByTestId('gallery-a01')).toBeVisible()
      await expectAccessible(page)
    })
  }
})
