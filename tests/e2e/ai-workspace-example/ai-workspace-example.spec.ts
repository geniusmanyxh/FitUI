import type { Page } from '@playwright/test'
import { expect, test } from '../../../internal/testing/src/playwright/index'

// A09 AI 工作台参考应用 e2e：会话管理、欢迎区与提示词、附件、流式回答、
// 停止保留内容、失败重试/复制/反馈、Markdown 与来源、后续问题、
// 历史分页与阅读位置保持、跟随与回底、会话切换隔离、明暗主题与四档视口。
// 应用 dev server 由 Playwright webServer 启动（FIT_AI_WORKSPACE_PORT，默认 5163）。

const APP_URL = 'http://localhost:' + (process.env.FIT_AI_WORKSPACE_TEST_PORT ?? 5163)

test.use({ baseURL: APP_URL })

function senderTextarea(page: Page) {
  return page.locator('.fit-ai-sender__inner')
}

function bubbleItems(page: Page) {
  return page.locator('.fit-ai-bubble-list__item')
}

function scroller(page: Page) {
  return page.locator('.fit-ai-bubble-list__scroll')
}

function conversationItem(page: Page, id: string) {
  return page.locator(`[data-conversation-id="${id}"]`)
}

async function openApp(page: Page, theme: 'light' | 'dark' = 'light'): Promise<void> {
  await page.goto(`/?theme=${theme}`)
  await expect(page.locator('[data-testid="aiw-app"]')).toBeVisible()
  await expect(page.locator('[data-testid="aiw-conversation-title"]')).toHaveText('产品规划讨论')
  await expect(bubbleItems(page)).toHaveCount(4)
}

async function selectConversation(page: Page, id: string): Promise<void> {
  await conversationItem(page, id).click()
}

async function setChunkDelay(page: Page, label: string): Promise<void> {
  await page.locator('[data-testid="aiw-sim-delay"]').click()
  await page.locator('.fit-select__dropdown:visible').getByRole('option', { name: label }).click()
}

async function toggleSim(page: Page, testId: string): Promise<void> {
  await page.locator(`[data-testid="${testId}"]`).click()
}

async function sendText(page: Page, text: string): Promise<void> {
  const textarea = senderTextarea(page)
  await textarea.fill(text)
  await textarea.press('Enter')
}

async function statValue(page: Page, testId: string): Promise<number> {
  return Number(await page.locator(`[data-testid="${testId}"]`).textContent())
}

async function horizontalOverflow(page: Page): Promise<number> {
  return page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
}

async function messageOffsetTop(page: Page, needle: string): Promise<number> {
  return page.evaluate((text) => {
    const container = document.querySelector<HTMLElement>('.fit-ai-bubble-list__scroll')
    if (!container) return Number.NaN
    const top = container.getBoundingClientRect().top
    const items = Array.from(container.querySelectorAll<HTMLElement>('.fit-ai-bubble-list__item'))
    const target = items.find((item) => (item.textContent ?? '').includes(text))
    if (!target) return Number.NaN
    return target.getBoundingClientRect().top - top
  }, needle)
}

test.beforeEach(async ({ page, context, browserName }) => {
  if (browserName === 'chromium') {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  } else {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: {
          writeText: () => Promise.resolve(),
          readText: () => Promise.resolve(''),
        },
      })
    })
  }
})

test('完整流程：会话切换/分组/新建/重命名 → 提示词 → 流式回答 → Markdown/来源/操作/后续问题', async ({
  page,
}) => {
  test.setTimeout(60_000)
  await openApp(page)
  await setChunkDelay(page, '200 ms（标准）')
  await expect(page.locator('[data-testid="aiw-activity-log"]')).toContainText('分片间隔：200 ms')
  await expect(page.locator('[data-testid="aiw-conversation-count"]')).toHaveText('共 3 个会话')
  await expect(page.locator('[data-testid="aiw-message-count"]')).toHaveText('4 条消息')

  // 分组折叠与展开
  const earlierToggle = page.locator('.fit-ai-conversations__group-toggle', { hasText: '更早' })
  await expect(earlierToggle).toHaveAttribute('aria-expanded', 'true')
  await earlierToggle.click()
  await expect(earlierToggle).toHaveAttribute('aria-expanded', 'false')
  await expect(conversationItem(page, 'conv-notes')).toHaveCount(0)
  await earlierToggle.click()
  await expect(earlierToggle).toHaveAttribute('aria-expanded', 'true')
  await expect(conversationItem(page, 'conv-notes')).toHaveCount(1)

  // 切换空会话（欢迎区与提示词）与长会话，再切回
  await selectConversation(page, 'conv-notes')
  await expect(page.locator('[data-testid="aiw-conversation-title"]')).toHaveText('组件命名约定')
  await expect(page.locator('[data-testid="aiw-welcome"]')).toBeVisible()
  await expect(page.locator('.fit-ai-welcome__title')).toHaveText('有什么可以帮你？')
  await expect(page.locator('[data-testid="aiw-welcome"] .fit-ai-bubble--system')).toContainText(
    '本地模拟',
  )
  await expect(page.locator('.fit-ai-prompts__item')).toHaveCount(4)

  await selectConversation(page, 'conv-release')
  await expect(page.locator('[data-testid="aiw-conversation-title"]')).toHaveText('发布检查清单')
  await expect(bubbleItems(page)).toHaveCount(8)
  await expect(page.locator('[data-testid="aiw-message-count"]')).toHaveText('8 条消息')

  await selectConversation(page, 'conv-planning')
  await expect(page.locator('[data-testid="aiw-conversation-title"]')).toHaveText('产品规划讨论')
  await expect(bubbleItems(page)).toHaveCount(4)

  // 新建会话并重命名
  await page.click('[data-testid="aiw-new-conversation"]')
  await expect(page.locator('[data-testid="aiw-conversation-count"]')).toHaveText('共 4 个会话')
  await expect(page.locator('[data-testid="aiw-conversation-title"]')).toHaveText('新会话 1')
  await expect(page.locator('[data-testid="aiw-message-count"]')).toHaveText('0 条消息')
  await expect(page.locator('[data-testid="aiw-welcome"]')).toBeVisible()

  const newItem = page.locator('.fit-ai-conversations__item', {
    has: page.locator('[data-conversation-id="conv-new-1"]'),
  })
  await newItem.locator('.fit-ai-conversations__rename').click()
  const renameInput = page.locator('.fit-ai-conversations__rename-input')
  await expect(renameInput).toHaveValue('新会话 1')
  await renameInput.fill('流式回答验收')
  await renameInput.press('Enter')
  await expect(conversationItem(page, 'conv-new-1')).toContainText('流式回答验收')
  await expect(page.locator('[data-testid="aiw-conversation-title"]')).toHaveText('流式回答验收')
  await expect(page.locator('[data-testid="aiw-activity-log"]')).toContainText(
    '重命名会话：流式回答验收',
  )

  // 快捷提示词填入
  await page.locator('.fit-ai-prompts__item', { hasText: '组件架构与 Vite 配置' }).click()
  await expect(senderTextarea(page)).toHaveValue(
    '请介绍 FitUI 2.0 的组件架构，并给出一个 Vite 配置示例。',
  )
  await expect(page.locator('[data-testid="aiw-activity-log"]')).toContainText(
    '已填入提示词：组件架构与 Vite 配置',
  )

  // 发送并验证流式态
  await page.locator('.fit-ai-sender__action--send').click()
  await expect(page.locator('.fit-ai-sender.is-loading')).toBeVisible()
  await expect(page.locator('.fit-ai-sender__action--stop')).toBeVisible()
  await expect(page.locator('.fit-ai-sender__action--send')).toHaveCount(0)
  await expect(page.locator('.fit-ai-sender__status')).toHaveText('正在生成回复')
  await expect(page.locator('[data-testid="aiw-composer-hint"]')).toHaveText(
    '正在生成，可点击停止并保留已生成内容',
  )
  await expect(bubbleItems(page)).toHaveCount(2)
  await expect(page.locator('.fit-ai-bubble--user').last()).toContainText(
    '请介绍 FitUI 2.0 的组件架构',
  )
  await expect(page.locator('.fit-ai-bubble--assistant.is-streaming')).toBeVisible()
  await expect(
    page.locator('[data-testid="aiw-thinking"] .fit-ai-thinking.is-running'),
  ).toBeVisible()

  // 等待完成
  const assistant = page.locator('.fit-ai-bubble--assistant').last()
  await expect(assistant).toHaveClass(/is-completed/, { timeout: 15_000 })
  await expect(page.locator('.fit-ai-sender.is-loading')).toHaveCount(0)
  await expect(page.locator('.fit-ai-sender__action--send')).toBeVisible()
  await expect(page.locator('.fit-ai-sender__status')).toHaveText('')

  // Markdown、代码块与高亮
  await expect(assistant.locator('.fit-ai-markdown__block h2')).toHaveText('组件架构')
  await expect(assistant.locator('.fit-ai-markdown__block strong').first()).toContainText(
    'FitUI 2.0',
  )
  await expect(assistant.locator('.fit-ai-markdown__block ul li')).toHaveCount(3)
  await expect(assistant.locator('.fit-ai-markdown__block li code').first()).toHaveText(
    'FitConfigProvider',
  )
  await expect(assistant.locator('.fit-ai-markdown__pre code')).toContainText('defineConfig')
  await expect(assistant.locator('.fit-ai-markdown__token--keyword').first()).toBeVisible({
    timeout: 10_000,
  })

  // 检查器：思考、工具调用、来源、操作与后续问题
  await expect(page.locator('[data-testid="aiw-thinking"] .fit-ai-thinking.is-done')).toBeVisible()
  await expect(page.locator('[data-testid="aiw-thinking"] .fit-ai-thinking__status')).toHaveText(
    '已完成',
  )
  const toolCall = page.locator('[data-testid="aiw-tool-call"] .fit-ai-tool-call')
  await expect(toolCall).toHaveClass(/is-success/)
  await expect(toolCall.locator('.fit-ai-tool-call__status')).toHaveText('执行成功')
  await expect(page.locator('[data-testid="aiw-sources"] .fit-ai-sources__item')).toHaveCount(3)
  await expect(page.locator('.fit-ai-sources__toggle')).toHaveText('展开其余 1 条来源')
  await page.locator('.fit-ai-sources__toggle').click()
  await expect(page.locator('[data-testid="aiw-sources"] .fit-ai-sources__item')).toHaveCount(4)
  await expect(page.locator('.fit-ai-sources__toggle')).toHaveText('收起来源')

  // 外链安全域名与点击记录（拦截外部请求并处理 popup）
  await page.context().route('https://fitui.example.com/**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'text/html; charset=utf-8',
      body: '<html><body>source</body></html>',
    }),
  )
  const externalLink = page.locator('.fit-ai-sources__link').first()
  await expect(externalLink).toHaveAttribute('href', 'https://fitui.example.com/guide/architecture')
  await expect(externalLink).toHaveAttribute('target', '_blank')
  const popupPromise = page.waitForEvent('popup')
  await externalLink.click()
  const popup = await popupPromise
  await expect(popup).toHaveURL(/fitui\.example\.com\/guide\/architecture/)
  await popup.close()
  await expect(page.locator('[data-testid="aiw-last-source"]')).toHaveText(
    '最近来源：FitUI 2.0 组件架构指南',
  )

  await page.locator('.fit-ai-sources__trigger', { hasText: '本地知识库：组件命名约定' }).click()
  await expect(page.locator('[data-testid="aiw-last-source"]')).toHaveText(
    '最近来源：本地知识库：组件命名约定',
  )
  await expect(page.locator('[data-testid="aiw-activity-log"]')).toContainText(
    '点击来源：本地知识库：组件命名约定',
  )

  // 复制成功与反馈切换
  await page.locator('.fit-ai-actions__button--copy').click()
  await expect(page.locator('.fit-ai-actions__status')).toHaveText('已复制')
  await expect(page.locator('[data-testid="aiw-copy-status"]')).toHaveText('复制成功')
  const likeButton = page.locator('.fit-ai-actions__button--like')
  const dislikeButton = page.locator('.fit-ai-actions__button--dislike')
  await likeButton.click()
  await expect(likeButton).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('[data-testid="aiw-activity-log"]')).toContainText('反馈：赞')
  await likeButton.click()
  await expect(likeButton).toHaveAttribute('aria-pressed', 'false')
  await expect(page.locator('[data-testid="aiw-activity-log"]')).toContainText('已取消反馈')
  await dislikeButton.click()
  await expect(dislikeButton).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('[data-testid="aiw-activity-log"]')).toContainText('反馈：踩')

  // 后续问题点击填入
  const firstSuggestion = page.locator('.fit-ai-suggestion__item').first()
  const suggestionLabel =
    (await firstSuggestion.locator('.fit-ai-suggestion__item-label').textContent()) ?? ''
  await firstSuggestion.click()
  await expect(senderTextarea(page)).toHaveValue(suggestionLabel)
  await expect(page.locator('[data-testid="aiw-activity-log"]')).toContainText(
    `已填入后续问题：${suggestionLabel}`,
  )

  // 自定义操作「重新生成」触发重新生成
  await expect(page.locator('[data-testid="aiw-stat-generations"]')).toHaveText('1')
  await expect(page.locator('[data-testid="aiw-stat-completed"]')).toHaveText('1')
  await page.locator('.fit-ai-actions__button--custom').click()
  await expect(page.locator('.fit-ai-sender.is-loading')).toBeVisible()
  await expect(assistant).toHaveClass(/is-completed/, { timeout: 15_000 })
  await expect(page.locator('[data-testid="aiw-stat-generations"]')).toHaveText('2')
  await expect(page.locator('[data-testid="aiw-stat-completed"]')).toHaveText('2')
  await expect(page.locator('[data-testid="aiw-activity-log"]')).toContainText('执行操作：重新生成')
  await expect(page.locator('[data-testid="aiw-activity-log"]')).toContainText('重新生成回答')
})

test('清空与删除会话：确认弹窗、消息提示、空会话与无会话禁用态', async ({ page }) => {
  test.setTimeout(60_000)
  await openApp(page)

  await page.click('[data-testid="aiw-clear-conversation"]')
  await expect(page.locator('[data-testid="aiw-confirm-text"]')).toBeVisible()
  await expect(page.locator('[data-testid="aiw-confirm-text"]')).toContainText(
    '将清空会话「产品规划讨论」中的全部消息与历史记录。',
  )
  await page.click('[data-testid="aiw-confirm-cancel"]')
  await expect(page.locator('[data-testid="aiw-confirm-text"]')).toBeHidden()
  await expect(bubbleItems(page)).toHaveCount(4)

  await page.click('[data-testid="aiw-clear-conversation"]')
  await page.click('[data-testid="aiw-confirm-ok"]')
  await expect(page.locator('[data-testid="aiw-confirm-text"]')).toBeHidden()
  await expect(page.locator('[data-testid="aiw-welcome"]')).toBeVisible()
  await expect(page.locator('[data-testid="aiw-message-count"]')).toHaveText('0 条消息')
  await expect(page.locator('[data-testid="aiw-activity-log"]')).toContainText('已清空会话')
  await expect(
    page.locator('.fit-message', { hasText: '已清空会话「产品规划讨论」' }),
  ).toBeVisible()

  // 删除当前会话 → 自动切换到下一个会话
  await page.click('[data-testid="aiw-delete-conversation"]')
  await expect(page.locator('[data-testid="aiw-confirm-text"]')).toContainText(
    '将删除会话「产品规划讨论」及其全部消息，此操作不可恢复。',
  )
  await page.click('[data-testid="aiw-confirm-ok"]')
  await expect(page.locator('[data-testid="aiw-conversation-count"]')).toHaveText('共 2 个会话')
  await expect(page.locator('[data-testid="aiw-conversation-title"]')).toHaveText('发布检查清单')
  await expect(page.locator('[data-testid="aiw-activity-log"]')).toContainText(
    '删除会话：产品规划讨论',
  )
  await expect(
    page.locator('.fit-message', { hasText: '已删除会话「产品规划讨论」' }),
  ).toBeVisible()

  // 删除全部会话 → 无会话空态与禁用态
  for (const title of ['发布检查清单', '组件命名约定']) {
    await expect(page.locator('[data-testid="aiw-conversation-title"]')).toHaveText(title)
    await page.click('[data-testid="aiw-delete-conversation"]')
    await page.click('[data-testid="aiw-confirm-ok"]')
  }
  await expect(page.locator('[data-testid="aiw-no-conversation"]')).toBeVisible()
  await expect(page.locator('[data-testid="aiw-conversation-title"]')).toHaveText('未选择会话')
  await expect(page.locator('[data-testid="aiw-conversation-count"]')).toHaveText('共 0 个会话')
  await expect(page.locator('.fit-ai-conversations__empty')).toContainText('暂无历史会话')
  await expect(page.locator('.fit-ai-sender.is-disabled')).toBeVisible()
  await expect(senderTextarea(page)).toBeDisabled()
  await expect(senderTextarea(page)).toHaveAttribute('placeholder', '请先新建会话')
  await expect(page.locator('[data-testid="aiw-composer-hint"]')).toHaveText('请先新建会话')
  await expect(page.locator('[data-testid="aiw-clear-conversation"]')).toBeDisabled()
  await expect(page.locator('[data-testid="aiw-delete-conversation"]')).toBeDisabled()

  // 新建会话恢复可用
  await page.click('[data-testid="aiw-new-conversation"]')
  await expect(page.locator('[data-testid="aiw-conversation-count"]')).toHaveText('共 1 个会话')
  await expect(page.locator('[data-testid="aiw-welcome"]')).toBeVisible()
  await expect(senderTextarea(page)).toBeEnabled()
  await expect(senderTextarea(page)).toHaveAttribute(
    'placeholder',
    '输入消息，Enter 发送，Shift+Enter 换行',
  )
})

test('停止生成保留已有内容，流式与上传中的输入区状态切换', async ({ page }) => {
  test.setTimeout(60_000)
  await openApp(page)
  await setChunkDelay(page, '400 ms（慢速）')
  await expect(page.locator('[data-testid="aiw-activity-log"]')).toContainText('分片间隔：400 ms')
  await page.click('[data-testid="aiw-new-conversation"]')
  await expect(page.locator('[data-testid="aiw-welcome"]')).toBeVisible()

  await sendText(page, '对比 Vue Vapor 与虚拟 DOM 的差异。')
  await expect(page.locator('.fit-ai-sender.is-loading')).toBeVisible()
  await expect(page.locator('.fit-ai-sender__action--stop')).toBeVisible()
  // 工具调用 running 窗口仅一个分片间隔：以 50ms 间隔轮询捕获瞬时状态
  await expect
    .poll(
      async () => {
        const tool = page.locator('[data-testid="aiw-tool-call"] .fit-ai-tool-call')
        if ((await tool.count()) === 0) return ''
        return (await tool.first().getAttribute('class')) ?? ''
      },
      { timeout: 5000, intervals: [50] },
    )
    .toContain('is-running')
  await expect(page.locator('.fit-ai-sender__status')).toHaveText('正在生成回复')
  await expect(page.locator('.fit-ai-bubble--assistant.is-streaming')).toBeVisible({
    timeout: 5000,
  })
  await expect(
    page.locator('[data-testid="aiw-thinking"] .fit-ai-thinking.is-running'),
  ).toBeVisible()
  const assistant = page.locator('.fit-ai-bubble--assistant').last()
  await expect(assistant.locator('.fit-ai-bubble__content')).toContainText('Vapor', {
    timeout: 5000,
  })
  await expect(assistant).toHaveClass(/is-streaming/)

  // 停止生成：状态 cancelled 且保留已有内容
  await page.locator('.fit-ai-sender__action--stop').click()
  await expect(assistant).toHaveClass(/is-cancelled/)
  await expect(assistant.locator('.fit-ai-bubble__status')).toHaveText('已取消生成')
  await expect(assistant.locator('.fit-ai-bubble__content')).toContainText('Vapor')
  const preserved = (
    (await assistant.locator('.fit-ai-bubble__content').textContent()) ?? ''
  ).trim()
  expect(preserved.length).toBeGreaterThan(0)
  expect(preserved).not.toContain('【切换后迟到分片】')
  await expect(page.locator('.fit-ai-sender.is-loading')).toHaveCount(0)
  await expect(page.locator('.fit-ai-sender__action--send')).toBeVisible()
  await expect(page.locator('.fit-ai-sender__status')).toHaveText('已停止生成')
  await expect(page.locator('[data-testid="aiw-composer-hint"]')).toHaveText(
    'Enter 发送 / Shift+Enter 换行',
  )
  await expect(page.locator('[data-testid="aiw-stat-generations"]')).toHaveText('1')
  await expect(page.locator('[data-testid="aiw-stat-cancelled"]')).toHaveText('1')
  await expect(page.locator('[data-testid="aiw-stat-completed"]')).toHaveText('0')
  await expect(page.locator('[data-testid="aiw-activity-log"]')).toContainText(
    '已停止生成：用户停止',
  )
  await expect(page.locator('[data-testid="aiw-thinking"] .fit-ai-thinking.is-done')).toBeVisible()

  // 附件上传期间禁用输入区，完成后恢复
  await page.click('[data-testid="aiw-add-image"]')
  await expect(
    page.locator('[data-testid="aiw-composer-attachments"] .fit-ai-attachments__item'),
  ).toHaveCount(1)
  await expect(
    page.locator('[data-testid="aiw-composer-attachments"] .fit-ai-attachments__status'),
  ).toHaveText(/等待上传|上传中…/)
  await expect(page.locator('.fit-ai-sender.is-disabled')).toBeVisible()
  await expect(senderTextarea(page)).toBeDisabled()
  await expect(page.locator('[data-testid="aiw-composer-hint"]')).toHaveText(
    '附件上传中，完成后可发送',
  )
  await expect(
    page.locator('[data-testid="aiw-composer-attachments"] .fit-ai-attachments__item.is-done'),
  ).toBeVisible({ timeout: 5000 })
  await expect(page.locator('.fit-ai-sender.is-disabled')).toHaveCount(0)
  await expect(senderTextarea(page)).toBeEnabled()
  await expect(page.locator('[data-testid="aiw-activity-log"]')).toContainText(
    '附件上传完成：architecture.svg',
  )
})

test('失败与重试：错误态、工具调用重试、操作条重试与统计', async ({ page }) => {
  test.setTimeout(60_000)
  await openApp(page)
  await page.click('[data-testid="aiw-new-conversation"]')
  await toggleSim(page, 'aiw-sim-fail')
  await expect(page.locator('[data-testid="aiw-sim-fail"]')).toHaveAttribute('aria-checked', 'true')

  await sendText(page, '生成一份发布前检查清单。')
  const assistant = page.locator('.fit-ai-bubble--assistant').last()
  await expect(assistant).toHaveClass(/is-error/, { timeout: 10_000 })
  await expect(assistant.locator('.fit-ai-bubble__status')).toHaveText('生成失败')
  await expect(assistant.locator('.fit-ai-bubble__content')).toContainText('发布前检查清单')
  await expect(page.locator('[data-testid="aiw-thinking"] .fit-ai-thinking.is-error')).toBeVisible()
  await expect(page.locator('[data-testid="aiw-thinking"] .fit-ai-thinking__status')).toHaveText(
    '思考失败',
  )
  const toolCall = page.locator('[data-testid="aiw-tool-call"] .fit-ai-tool-call')
  await expect(toolCall).toHaveClass(/is-error/)
  await expect(toolCall.locator('.fit-ai-tool-call__status')).toHaveText('执行失败')
  await expect(toolCall.locator('.fit-ai-tool-call__retry')).toBeVisible()
  await expect(page.locator('[data-testid="aiw-stat-generations"]')).toHaveText('1')
  await expect(page.locator('[data-testid="aiw-stat-errors"]')).toHaveText('1')
  await expect(page.locator('[data-testid="aiw-stat-completed"]')).toHaveText('0')

  // 工具调用重试成功
  await toolCall.locator('.fit-ai-tool-call__retry').click()
  await expect(assistant).toHaveClass(/is-completed/, { timeout: 10_000 })
  await expect(assistant.locator('.fit-ai-bubble__status')).toHaveText('')
  await expect(toolCall).toHaveClass(/is-success/)
  await expect(toolCall.locator('.fit-ai-tool-call__status')).toHaveText('执行成功')
  await expect(page.locator('[data-testid="aiw-sources"] .fit-ai-sources__item')).toHaveCount(2)
  await expect(page.locator('[data-testid="aiw-stat-generations"]')).toHaveText('2')
  await expect(page.locator('[data-testid="aiw-stat-errors"]')).toHaveText('1')
  await expect(page.locator('[data-testid="aiw-stat-completed"]')).toHaveText('1')

  // 操作条重试失败 → 再次重试成功
  await toggleSim(page, 'aiw-sim-fail')
  await page.locator('.fit-ai-actions__button--retry').click()
  await expect(assistant).toHaveClass(/is-error/, { timeout: 10_000 })
  await expect(page.locator('[data-testid="aiw-stat-generations"]')).toHaveText('3')
  await expect(page.locator('[data-testid="aiw-stat-errors"]')).toHaveText('2')
  await expect(page.locator('[data-testid="aiw-stat-completed"]')).toHaveText('1')
  await expect(page.locator('[data-testid="aiw-activity-log"]')).toContainText('重新生成回答')

  await page.locator('.fit-ai-actions__button--retry').click()
  await expect(assistant).toHaveClass(/is-completed/, { timeout: 10_000 })
  await expect(page.locator('[data-testid="aiw-stat-generations"]')).toHaveText('4')
  await expect(page.locator('[data-testid="aiw-stat-errors"]')).toHaveText('2')
  await expect(page.locator('[data-testid="aiw-stat-completed"]')).toHaveText('2')
  await expect(page.locator('[data-testid="aiw-activity-log"]')).toContainText('回答生成完成')
})

test('复制失败态：剪贴板拒绝时提示复制失败并记录日志', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: () => Promise.reject(new Error('clipboard denied (test)')),
        readText: () => Promise.resolve(''),
      },
    })
  })
  await openApp(page)
  await page.locator('.fit-ai-actions__button--copy').click()
  await expect(page.locator('.fit-ai-actions__status')).toHaveText('复制失败')
  await expect(page.locator('[data-testid="aiw-copy-status"]')).toHaveText('复制失败')
  await expect(page.locator('[data-testid="aiw-activity-log"]')).toContainText('复制回答内容失败')
})

test('附件：上传失败移除、图片与文件上传完成并随消息发送', async ({ page }) => {
  test.setTimeout(60_000)
  const requests: string[] = []
  page.on('request', (request) => requests.push(request.url()))
  await openApp(page)
  await page.click('[data-testid="aiw-new-conversation"]')
  await toggleSim(page, 'aiw-sim-attachment-fail')

  // 上传失败与移除
  await page.click('[data-testid="aiw-add-file"]')
  const composerAttachments = page.locator('[data-testid="aiw-composer-attachments"]')
  await expect(composerAttachments.locator('.fit-ai-attachments__item')).toHaveCount(1)
  await expect(composerAttachments.locator('.fit-ai-attachments__item.is-error')).toBeVisible({
    timeout: 5000,
  })
  await expect(composerAttachments.locator('.fit-ai-attachments__status')).toHaveText('上传失败')
  await expect(page.locator('[data-testid="aiw-activity-log"]')).toContainText(
    '附件上传失败：release-checklist.md',
  )
  await expect(page.locator('.fit-ai-sender.is-disabled')).toBeVisible()
  await expect(page.locator('[data-testid="aiw-composer-hint"]')).toHaveText(
    '存在上传失败的附件，请移除后发送',
  )
  await page.getByRole('button', { name: '移除 release-checklist.md' }).click()
  await expect(composerAttachments.locator('.fit-ai-attachments__item')).toHaveCount(0)
  await expect(page.locator('.fit-ai-sender.is-disabled')).toHaveCount(0)
  await expect(page.locator('[data-testid="aiw-activity-log"]')).toContainText(
    '移除附件：release-checklist.md',
  )

  // 图片与文件上传完成
  await page.click('[data-testid="aiw-add-image"]')
  await expect(composerAttachments.locator('.fit-ai-attachments__item.is-done')).toBeVisible({
    timeout: 5000,
  })
  await expect(composerAttachments.locator('.fit-ai-attachments__thumb')).toHaveAttribute(
    'src',
    '/mock-files/architecture.svg',
  )
  await expect(composerAttachments.locator('.fit-ai-attachments__thumb')).toHaveAttribute(
    'alt',
    'architecture.svg',
  )
  await page.click('[data-testid="aiw-add-file"]')
  await expect(composerAttachments.locator('.fit-ai-attachments__item.is-done')).toHaveCount(2, {
    timeout: 5000,
  })
  await expect(page.locator('[data-testid="aiw-activity-log"]')).toContainText(
    '附件上传完成：architecture.svg',
  )
  await expect(page.locator('[data-testid="aiw-activity-log"]')).toContainText(
    '附件上传完成：release-checklist.md',
  )
  await expect(page.locator('[data-testid="aiw-stat-attachments"]')).toHaveText('3')

  // 随消息发送：待发送附件清空，已发送附件在检查器展示
  await sendText(page, '请结合附件生成发布前检查清单。')
  await expect(composerAttachments.locator('.fit-ai-attachments__item')).toHaveCount(0)
  await expect(page.locator('.fit-ai-bubble--user').last()).toContainText(
    '请结合附件生成发布前检查清单',
  )
  const sentAttachments = page.locator('[data-testid="aiw-sent-attachments"]')
  await expect(sentAttachments.locator('.fit-ai-attachments__item')).toHaveCount(2)
  await expect(sentAttachments).toContainText('architecture.svg')
  await expect(sentAttachments).toContainText('release-checklist.md')
  const assistant = page.locator('.fit-ai-bubble--assistant').last()
  await expect(assistant).toHaveClass(/is-completed/, { timeout: 10_000 })
  await expect(assistant.locator('.fit-ai-bubble__content')).toContainText('已结合附件')
  await expect(assistant.locator('.fit-ai-bubble__content')).toContainText('architecture.svg')
  await expect(assistant.locator('.fit-ai-bubble__content')).toContainText('release-checklist.md')

  // 全部请求均指向本地应用，无外部请求
  expect(requests.length).toBeGreaterThan(0)
  for (const url of requests) {
    expect(url.startsWith(APP_URL), `不应请求外部地址：${url}`).toBe(true)
  }
})

test('历史消息分页、阅读位置保持、暂停跟随与新消息回底', async ({ page }) => {
  test.setTimeout(60_000)
  await openApp(page)
  await selectConversation(page, 'conv-release')
  await expect(page.locator('[data-testid="aiw-conversation-title"]')).toHaveText('发布检查清单')
  await expect(bubbleItems(page)).toHaveCount(8)
  await expect(page.locator('.fit-ai-bubble-list__history-button')).toHaveText('加载更早消息')

  // 上滚到顶：暂停跟随并自动加载更早历史
  const listScroller = scroller(page)
  await expect
    .poll(async () =>
      listScroller.evaluate((el) => el.scrollHeight - el.scrollTop - el.clientHeight),
    )
    .toBeLessThanOrEqual(24)
  await listScroller.evaluate((el) => {
    el.scrollTop = 0
    el.dispatchEvent(new Event('scroll'))
  })
  await expect(page.locator('[data-testid="aiw-follow-state"]')).toHaveText('已暂停跟随')
  const anchorBefore = await messageOffsetTop(page, '第 17 条历史消息')
  expect(Number.isFinite(anchorBefore)).toBe(true)

  await expect(page.locator('.fit-ai-bubble-list__history-loading')).toBeVisible()
  await expect(page.locator('.fit-ai-bubble-list__history-loading')).toHaveText('正在加载历史消息…')
  await expect(bubbleItems(page)).toHaveCount(16, { timeout: 5000 })
  await expect(page.locator('[data-testid="aiw-stat-history"]')).toHaveText('1')
  await expect(page.locator('[data-testid="aiw-activity-log"]')).toContainText(
    '已加载 8 条历史消息',
  )
  await expect(page.locator('[data-testid="aiw-message-count"]')).toHaveText('16 条消息')

  // prepend 后原阅读位置保持：第 17 条消息相对滚动容器的偏移不变，滚动位置已补偿
  await expect.poll(async () => listScroller.evaluate((el) => el.scrollTop)).toBeGreaterThan(0)
  const anchorAfter = await messageOffsetTop(page, '第 17 条历史消息')
  expect(Math.abs(anchorAfter - anchorBefore)).toBeLessThanOrEqual(2)
  await expect(page.locator('[data-testid="aiw-follow-state"]')).toHaveText('已暂停跟随')

  // 第二次加载（再次上滚触发）→ 24 条并分批补全，阅读位置保持在第 9 条
  await listScroller.evaluate((el) => {
    el.scrollTop = 0
    el.dispatchEvent(new Event('scroll'))
  })
  const anchor9Before = await messageOffsetTop(page, '第 9 条历史消息')
  await expect(page.locator('.fit-ai-bubble-list__history-loading')).toBeVisible()
  await expect(bubbleItems(page)).toHaveCount(24, { timeout: 5000 })
  await expect(page.locator('.fit-ai-bubble-list__history-button')).toHaveCount(0)
  await expect(page.locator('[data-testid="aiw-stat-history"]')).toHaveText('2')
  await expect(page.locator('[data-testid="aiw-message-count"]')).toHaveText('24 条消息')
  await expect.poll(async () => listScroller.evaluate((el) => el.scrollTop)).toBeGreaterThan(0)
  await expect
    .poll(async () => {
      const offset = await messageOffsetTop(page, '第 9 条历史消息')
      return Math.abs(offset - anchor9Before)
    })
    .toBeLessThanOrEqual(2)

  // 暂停跟随时发送新消息：显示回底按钮，点击后恢复跟随
  await sendText(page, '请补充发布后的回滚步骤。')
  const newButton = page.locator('.fit-ai-bubble-list__new')
  await expect(newButton).toBeVisible()
  await expect(newButton).toHaveText('新消息')
  await expect(page.locator('[data-testid="aiw-follow-state"]')).toHaveText('已暂停跟随')
  await newButton.click()
  await expect(page.locator('[data-testid="aiw-follow-state"]')).toHaveText('跟随中')
  await expect(newButton).toHaveCount(0)
  await expect
    .poll(async () =>
      listScroller.evaluate((el) => el.scrollHeight - el.scrollTop - el.clientHeight),
    )
    .toBeLessThanOrEqual(24)
  const assistant = page.locator('.fit-ai-bubble--assistant').last()
  await expect(assistant).toHaveClass(/is-completed/, { timeout: 10_000 })
})

test('历史加载失败与重试恢复', async ({ page }) => {
  await openApp(page)
  await selectConversation(page, 'conv-release')
  await expect(bubbleItems(page)).toHaveCount(8)
  await toggleSim(page, 'aiw-sim-history-fail')
  await scroller(page).evaluate((el) => {
    el.scrollTop = 0
    el.dispatchEvent(new Event('scroll'))
  })
  const error = page.locator('.fit-ai-bubble-list__history-error')
  await expect(error).toBeVisible({ timeout: 5000 })
  await expect(error).toHaveText('历史消息加载失败')
  await expect(error).toHaveAttribute('role', 'alert')
  await expect(page.locator('.fit-ai-bubble-list__history-button')).toHaveText('重试加载历史消息')
  await expect(page.locator('[data-testid="aiw-activity-log"]')).toContainText(
    '历史消息加载失败（模拟）',
  )
  await expect(page.locator('[data-testid="aiw-stat-history"]')).toHaveText('0')

  await page.locator('.fit-ai-bubble-list__history-button').click()
  await expect(page.locator('.fit-ai-bubble-list__history-error')).toHaveCount(0)
  await expect(bubbleItems(page)).toHaveCount(16, { timeout: 5000 })
  await expect(page.locator('[data-testid="aiw-stat-history"]')).toHaveText('1')
  await expect(page.locator('[data-testid="aiw-activity-log"]')).toContainText(
    '已加载 8 条历史消息',
  )
})

test('会话切换与新建会话取消旧请求，乱序/迟到分片被丢弃', async ({ page }) => {
  test.setTimeout(60_000)
  await openApp(page)
  await setChunkDelay(page, '400 ms（慢速）')
  await toggleSim(page, 'aiw-sim-out-of-order')
  await expect(page.locator('[data-testid="aiw-sim-out-of-order"]')).toHaveAttribute(
    'aria-checked',
    'true',
  )
  await page.click('[data-testid="aiw-new-conversation"]')
  await expect(page.locator('[data-testid="aiw-conversation-title"]')).toHaveText('新会话 1')
  await sendText(page, '对比 Vue Vapor 与虚拟 DOM 的差异。')
  await expect(page.locator('.fit-ai-bubble--assistant.is-streaming')).toBeVisible({
    timeout: 5000,
  })
  await expect(page.locator('.fit-ai-bubble--assistant .fit-ai-bubble__content')).toContainText(
    'Vapor',
    { timeout: 5000 },
  )

  // 切换会话：旧请求取消，迟到分片丢弃，不写入当前会话
  await selectConversation(page, 'conv-planning')
  await expect(page.locator('[data-testid="aiw-conversation-title"]')).toHaveText('产品规划讨论')
  await expect(bubbleItems(page)).toHaveCount(4)
  await expect(page.locator('.fit-ai-sender.is-loading')).toHaveCount(0)
  await expect(page.locator('[data-testid="aiw-activity-log"]')).toContainText(
    '已停止生成：切换会话',
  )
  await expect(page.locator('[data-testid="aiw-activity-log"]')).toContainText('丢弃迟到分片：', {
    timeout: 5000,
  })
  await expect.poll(async () => statValue(page, 'aiw-stat-late')).toBeGreaterThanOrEqual(1)
  await expect(page.locator('[data-testid="aiw-stat-cancelled"]')).toHaveText('1')
  const currentAssistant = page.locator('.fit-ai-bubble--assistant').last()
  await expect(currentAssistant.locator('.fit-ai-bubble__content')).not.toContainText(
    '【切换后迟到分片】',
  )
  await expect(currentAssistant.locator('.fit-ai-bubble__content')).not.toContainText(
    '【迟到分片】',
  )

  // 切回旧会话：消息为已取消且不含迟到分片
  await selectConversation(page, 'conv-new-1')
  const cancelled = page.locator('.fit-ai-bubble--assistant').last()
  await expect(cancelled).toHaveClass(/is-cancelled/)
  await expect(cancelled.locator('.fit-ai-bubble__status')).toHaveText('已取消生成')
  await expect(cancelled.locator('.fit-ai-bubble__content')).not.toContainText('【切换后迟到分片】')

  // 乱序模式下的流内迟到分片同样丢弃
  await sendText(page, '对比 Vue Vapor 与虚拟 DOM 的差异。')
  const regenerated = page.locator('.fit-ai-bubble--assistant').last()
  await expect(regenerated).toHaveClass(/is-completed/, { timeout: 15_000 })
  await expect(regenerated.locator('.fit-ai-bubble__content')).toContainText('Vapor')
  await expect(regenerated.locator('.fit-ai-bubble__content')).not.toContainText('【迟到分片】')
  await expect(regenerated.locator('.fit-ai-bubble__content')).not.toContainText(
    '【切换后迟到分片】',
  )
  await expect.poll(async () => statValue(page, 'aiw-stat-late')).toBeGreaterThanOrEqual(2)

  // 新建会话同样取消旧请求并丢弃迟到分片
  await selectConversation(page, 'conv-notes')
  await expect(page.locator('[data-testid="aiw-welcome"]')).toBeVisible()
  await sendText(page, '生成一份发布前检查清单。')
  await expect(page.locator('.fit-ai-bubble--assistant.is-streaming')).toBeVisible({
    timeout: 5000,
  })
  await page.click('[data-testid="aiw-new-conversation"]')
  await expect(page.locator('[data-testid="aiw-conversation-title"]')).toHaveText('新会话 2')
  await expect(page.locator('[data-testid="aiw-welcome"]')).toBeVisible()
  await expect(page.locator('[data-testid="aiw-stat-cancelled"]')).toHaveText('2')
  await expect.poll(async () => statValue(page, 'aiw-stat-late')).toBeGreaterThanOrEqual(3)
  await expect(page.locator('[data-testid="aiw-activity-log"]')).toContainText('新建会话：新会话 2')
})

test('亮暗主题切换与持久化', async ({ page }) => {
  await openApp(page, 'light')
  await expect(page.locator('html')).toHaveAttribute('data-fit-theme', 'light')
  await expect(page.locator('[data-testid="aiw-theme-state"]')).toHaveText('亮色主题')
  await page.click('[data-testid="aiw-theme-toggle"]')
  await expect(page.locator('html')).toHaveAttribute('data-fit-theme', 'dark')
  await expect(page.locator('[data-testid="aiw-theme-state"]')).toHaveText('暗色主题')
  expect(await page.evaluate(() => localStorage.getItem('fit-theme'))).toBe('dark')

  await page.goto('/')
  await expect(page.locator('[data-testid="aiw-app"]')).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-fit-theme', 'dark')
  await expect(page.locator('[data-testid="aiw-theme-state"]')).toHaveText('暗色主题')
  await page.click('[data-testid="aiw-theme-toggle"]')
  await expect(page.locator('html')).toHaveAttribute('data-fit-theme', 'light')
  await expect(page.locator('[data-testid="aiw-theme-state"]')).toHaveText('亮色主题')
  expect(await page.evaluate(() => localStorage.getItem('fit-theme'))).toBe('light')
})

test('当前视口无横向溢出且布局可用', async ({ page }) => {
  test.setTimeout(60_000)
  await openApp(page)
  for (const testId of [
    'aiw-header',
    'aiw-sidebar',
    'aiw-chat',
    'aiw-composer',
    'aiw-simulation',
  ]) {
    await expect(page.locator(`[data-testid="${testId}"]`)).toBeVisible()
  }
  expect(await horizontalOverflow(page)).toBeLessThanOrEqual(1)

  const viewport = page.viewportSize()
  const width = viewport?.width ?? 0
  for (const selector of [
    '[data-testid="aiw-sidebar"]',
    '[data-testid="aiw-main"]',
    '[data-testid="aiw-inspector"]',
  ]) {
    const box = await page.locator(selector).boundingBox()
    expect(box, `${selector} 应有布局尺寸`).not.toBeNull()
    expect(box!.x).toBeGreaterThanOrEqual(-1)
    expect(box!.x + box!.width).toBeLessThanOrEqual(width + 1)
  }

  // 长会话与发送消息后仍无横向溢出
  await selectConversation(page, 'conv-release')
  await expect(bubbleItems(page)).toHaveCount(8)
  expect(await horizontalOverflow(page)).toBeLessThanOrEqual(1)

  await page.click('[data-testid="aiw-new-conversation"]')
  await sendText(page, '生成一份发布前检查清单。')
  const assistant = page.locator('.fit-ai-bubble--assistant').last()
  await expect(assistant).toHaveClass(/is-completed/, { timeout: 10_000 })
  await expect(assistant.locator('.fit-ai-markdown__pre')).toBeVisible()
  expect(await horizontalOverflow(page)).toBeLessThanOrEqual(1)
  await expect(page.locator('[data-testid="aiw-composer"]')).toBeVisible()
})
