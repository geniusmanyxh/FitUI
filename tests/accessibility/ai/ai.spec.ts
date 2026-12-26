import {
  disableAnimations,
  expect,
  expectAccessible,
  test,
} from '../../../internal/testing/src/playwright/index'
import { freezeStreamAndResume, openFullChat } from '../../e2e/ai/helpers'

// Q02 AI 无障碍（计划 13.6）：full-chat 动态四态（streaming/cancelled/error/completed）
// 明暗两主题 axe 零 serious/critical；live region 语义与键盘可达；画廊 AI 分片明暗。
// streaming 态用 clock 定格后冻结模拟流再 resume（axe 内部计时器需真实时间推进）。
// 与 a03（静态演示页 axe）互补：本文件覆盖流式动态状态下的无障碍不回归。

for (const theme of ['light', 'dark'] as const) {
  test(`full-chat ${theme} 动态四态（streaming/cancelled/error/completed）无 serious/critical 违规`, async ({
    page,
  }) => {
    const { chat, status, textarea } = await openFullChat(page, theme)
    await textarea.fill('无障碍测试')
    await textarea.press('Enter')
    // t460：streaming 中段定格，冻结模拟流后恢复时钟供 axe 运行
    await page.clock.runFor(460)
    await expect(status).toHaveText('streaming')
    await freezeStreamAndResume(page)
    await disableAnimations(page)
    await expectAccessible(page)

    // 停止 → cancelled（abort 监听仍在，冻结的 delay 立即 resolve）
    await chat.getByRole('button', { name: '停止生成' }).click()
    await expect(status).toHaveText('cancelled')
    await expectAccessible(page)

    // 错误态：fail-next 后重发（时钟已恢复，真实计时等待终态）
    await page.getByTestId('full-chat-fail-next').click()
    await textarea.fill('错误测试')
    await textarea.press('Enter')
    await expect(status).toHaveText('error', { timeout: 10_000 })
    await expectAccessible(page)

    // 重试 → completed
    await textarea.fill('完成测试')
    await textarea.press('Enter')
    await expect(status).toHaveText('completed', { timeout: 10_000 })
    await expectAccessible(page)
  })
}

test('full-chat：live region 语义、输入 label 关联与提示词键盘可达', async ({ page }) => {
  await page.goto('/demo/ai/chat/full-chat?theme=light')
  const chat = page.getByTestId('full-chat')
  const status = page.getByTestId('full-chat-status')
  await expect(status).toBeVisible()
  // 消息列表 live region：role=log + aria-live=polite + 键盘可达
  const log = chat.getByRole('log')
  await expect(log).toHaveAttribute('aria-live', 'polite')
  await expect(log).toHaveAttribute('aria-label', '消息列表')
  await expect(log).toHaveAttribute('tabindex', '0')
  // 输入框经隐藏 label for 关联可访问名
  const textbox = page.getByRole('textbox', { name: '消息输入' })
  await expect(textbox).toBeVisible()
  // 提示词按钮键盘可达：聚焦后 Enter 触发选择
  const prompt = chat.getByRole('button', { name: '自我介绍' })
  await prompt.focus()
  await expect(prompt).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(textbox).toHaveValue('请介绍一下你自己')
  // streaming 期状态播报：role=status 常驻 live region 文本切换（50ms 密集轮询捕捉瞬态）
  await textbox.press('Enter')
  const bubbleStatus = chat
    .locator('.fit-ai-bubble-list__item')
    .last()
    .locator('.fit-ai-bubble__status')
  await expect(bubbleStatus).toHaveAttribute('role', 'status')
  await expect
    .poll(() => bubbleStatus.textContent(), { timeout: 5_000, intervals: [50] })
    .toBe('正在生成…')
  await chat.getByRole('button', { name: '停止生成' }).click()
  await expect(status).toHaveText('cancelled')
})

// 画廊侧（AI 分片 a01/a02/a03）：baseURL 覆盖为 component-gallery 宿主，按分片限定扫描。
test.describe('画廊 AI 分片', () => {
  test.use({ baseURL: 'http://localhost:' + (process.env.FIT_GALLERY_TEST_PORT ?? 5310) })

  for (const theme of ['light', 'dark'] as const) {
    test(`画廊 AI 分片 ${theme} 无 serious/critical 无障碍违规`, async ({ page }) => {
      await page.goto(`/?theme=${theme}`)
      await disableAnimations(page)
      for (const id of ['gallery-a01', 'gallery-a02', 'gallery-a03']) {
        await expect(page.getByTestId(id)).toBeVisible()
      }
      await expectAccessible(page, {
        include: [
          '[data-testid="gallery-a01"]',
          '[data-testid="gallery-a02"]',
          '[data-testid="gallery-a03"]',
        ],
      })
    })
  }
})
