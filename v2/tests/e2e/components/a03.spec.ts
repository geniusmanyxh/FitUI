import { expect, test } from '../../../internal/testing/src/playwright/index'

// A03 AI 会话组件 e2e：打 playground 独立演示页（/demo/ai/<组件>/<示例>）。
// 覆盖 BubbleList 跟随/上滚暂停/新消息提示/回底恢复/流式增量，
// Chat 默认组合与 full-chat 全链路（完成/停止/取消/错误），移动端容器内滚动页面不溢出。

const FULL_REPLY = '你好，我是 Fit 助手。很高兴为你服务！'

test('BubbleList：列表语义与初始自动落底', async ({ page }) => {
  await page.goto('/demo/ai/bubble-list/follow?theme=light')
  const panel = page.getByTestId('bubble-list-follow')
  const log = panel.getByRole('log')
  await expect(log).toHaveAttribute('aria-live', 'polite')
  await expect(log).toHaveAttribute('aria-label', '跟随消息列表')
  await expect(log).toHaveAttribute('tabindex', '0')
  await expect(panel.locator('.fit-ai-bubble-list__item')).toHaveCount(20)
  // 初始落底
  await expect
    .poll(() => log.evaluate((el) => el.scrollHeight - el.scrollTop - el.clientHeight))
    .toBeLessThanOrEqual(1)
})

test('BubbleList：新消息与流式增量自动跟随到底', async ({ page }) => {
  await page.goto('/demo/ai/bubble-list/follow?theme=light')
  const panel = page.getByTestId('bubble-list-follow')
  const log = panel.getByRole('log')
  const distance = () => log.evaluate((el) => el.scrollHeight - el.scrollTop - el.clientHeight)

  await page.getByTestId('bubble-list-add').click()
  await expect(panel.locator('.fit-ai-bubble-list__item')).toHaveCount(21)
  await expect.poll(distance).toBeLessThanOrEqual(1)

  await page.getByTestId('bubble-list-stream').click()
  await expect(panel.locator('.fit-ai-bubble-list__item').last()).toContainText(
    '上滚暂停后出现「新消息」按钮。',
    { timeout: 10_000 },
  )
  await expect.poll(distance).toBeLessThanOrEqual(1)
})

test('BubbleList：上滚暂停跟随 → 新消息提示 → 点击回底恢复', async ({ page }) => {
  await page.goto('/demo/ai/bubble-list/follow?theme=light')
  const panel = page.getByTestId('bubble-list-follow')
  const log = panel.getByRole('log')
  const state = page.getByTestId('bubble-list-follow-state')
  await expect(state).toHaveText('following')

  // 用户主动上滚：暂停跟随
  await log.evaluate((el) => {
    el.scrollTop = 0
  })
  await expect(state).toHaveText('paused')

  // 暂停期间新消息：不拉底，出现「新消息」按钮
  await page.getByTestId('bubble-list-add').click()
  await expect(panel.getByRole('button', { name: '新消息' })).toBeVisible()
  expect(await log.evaluate((el) => el.scrollTop)).toBeLessThanOrEqual(1)

  // 点击回底：恢复跟随、按钮消失
  await panel.getByRole('button', { name: '新消息' }).click()
  await expect(state).toHaveText('following')
  await expect(panel.getByRole('button', { name: '新消息' })).toBeHidden()
  await expect
    .poll(() => log.evaluate((el) => el.scrollHeight - el.scrollTop - el.clientHeight))
    .toBeLessThanOrEqual(1)

  // 恢复后新消息继续自动跟随
  await page.getByTestId('bubble-list-add').click()
  await expect
    .poll(() => log.evaluate((el) => el.scrollHeight - el.scrollTop - el.clientHeight))
    .toBeLessThanOrEqual(1)
})

test('Chat：默认组合与发送回显', async ({ page }) => {
  await page.goto('/demo/ai/chat/basic?theme=light')
  const chat = page.getByTestId('chat-basic')
  await expect(chat).toHaveAttribute('aria-label', '基础会话')
  await expect(chat.getByRole('log')).toBeVisible()
  const textarea = chat.locator('textarea')
  await textarea.fill('布局好用吗')
  await textarea.press('Enter')
  await expect(chat).toContainText('布局好用吗')
  await expect(chat).toContainText('收到：布局好用吗')
  await expect(textarea).toHaveValue('')
})

test('full-chat：发送 → pending → streaming → completed', async ({ page }) => {
  await page.goto('/demo/ai/chat/full-chat?theme=light')
  const status = page.getByTestId('full-chat-status')
  const chat = page.getByTestId('full-chat')
  // streaming 为 ~370ms 瞬态：toHaveText 退避轮询（500ms 间隔）会确定性跳过该窗口，
  // 改用页内观察器记录状态变迁序列断言全链路（theme.spec 历史记录同范式）。
  // 先等挂载：chromium/webkit 的 load 事件可能早于 vapor 演示挂载完成。
  await expect(status).toBeVisible()
  await page.evaluate(() => {
    const w = window as unknown as { __a03States: string[] }
    const el = document.querySelector('[data-testid="full-chat-status"]')!
    w.__a03States = [el.textContent ?? '']
    new MutationObserver(() => {
      const text = el.textContent ?? ''
      if (w.__a03States[w.__a03States.length - 1] !== text) w.__a03States.push(text)
    }).observe(el, { childList: true, characterData: true, subtree: true })
  })
  const textarea = chat.locator('textarea')
  await textarea.fill('介绍一下你自己')
  await textarea.press('Enter')
  await expect(status).toHaveText('completed', { timeout: 10_000 })
  const states = await page.evaluate(
    () => (window as unknown as { __a03States: string[] }).__a03States,
  )
  expect(states).toEqual(['completed', 'pending', 'streaming', 'completed'])
  await expect(chat.locator('.fit-ai-bubble-list__item').last()).toContainText(FULL_REPLY)
  await expect(textarea).toHaveValue('')
  await expect(chat.getByRole('button', { name: '发送' })).toBeVisible()
})

test('full-chat：streaming 期停止 → cancelled 且内容保留', async ({ page }) => {
  await page.goto('/demo/ai/chat/full-chat?theme=light')
  const status = page.getByTestId('full-chat-status')
  const chat = page.getByTestId('full-chat')
  await chat.locator('textarea').fill('停止测试')
  await chat.locator('textarea').press('Enter')
  // 50ms 密集轮询捕捉 ~370ms 的 streaming 瞬态（默认退避间隔会跳过），随即停止
  await expect
    .poll(() => status.textContent(), { timeout: 5_000, intervals: [50] })
    .toBe('streaming')
  await chat.getByRole('button', { name: '停止生成' }).click()
  await expect(status).toHaveText('cancelled')
  const content = chat.locator('.fit-ai-bubble-list__item .fit-ai-bubble__content').last()
  await expect(content).not.toBeEmpty()
  await expect(content).not.toContainText(FULL_REPLY)
})

test('full-chat：pending 期取消 → cancelled', async ({ page }) => {
  await page.goto('/demo/ai/chat/full-chat?theme=light')
  const status = page.getByTestId('full-chat-status')
  const chat = page.getByTestId('full-chat')
  await chat.locator('textarea').fill('取消测试')
  await chat.locator('textarea').press('Enter')
  await chat.getByRole('button', { name: '停止生成' }).click()
  await expect(status).toHaveText('cancelled')
  await expect(chat.getByRole('button', { name: '发送' })).toBeVisible()
})

test('full-chat：错误路径 → error 且已产出内容保留', async ({ page }) => {
  await page.goto('/demo/ai/chat/full-chat?theme=light')
  const status = page.getByTestId('full-chat-status')
  const chat = page.getByTestId('full-chat')
  await page.getByTestId('full-chat-fail-next').click()
  await expect(page.getByTestId('full-chat-fail-next')).toHaveAttribute('aria-pressed', 'true')
  await chat.locator('textarea').fill('错误测试')
  await chat.locator('textarea').press('Enter')
  await expect(status).toHaveText('error', { timeout: 10_000 })
  const content = chat.locator('.fit-ai-bubble-list__item .fit-ai-bubble__content').last()
  await expect(content).not.toBeEmpty()
  await expect(content).not.toContainText(FULL_REPLY)
})

test('full-chat：提示词选择填入输入框', async ({ page }) => {
  await page.goto('/demo/ai/chat/full-chat?theme=light')
  const chat = page.getByTestId('full-chat')
  await chat.getByRole('button', { name: '自我介绍' }).click()
  await expect(chat.locator('textarea')).toHaveValue('请介绍一下你自己')
})

test('Chat：移动端视口容器内滚动，页面不整体溢出', async ({ page }) => {
  await page.goto('/demo/ai/chat/full-chat?theme=light')
  const chat = page.getByTestId('full-chat')
  const log = chat.getByRole('log')
  // 长输入撑高消息区：滚动发生在容器内部
  await chat.locator('textarea').fill('长消息'.repeat(120))
  await chat.locator('textarea').press('Enter')
  await expect
    .poll(() => log.evaluate((el) => el.scrollHeight - el.clientHeight))
    .toBeGreaterThan(0)
  expect(await log.evaluate((el) => getComputedStyle(el).overflowY)).toBe('auto')
  // 页面不整体溢出（纵横两向）
  const overflow = await page.evaluate(() => ({
    y: document.documentElement.scrollHeight - window.innerHeight,
    x: document.documentElement.scrollWidth - window.innerWidth,
  }))
  expect(overflow.y).toBeLessThanOrEqual(1)
  expect(overflow.x).toBeLessThanOrEqual(1)
})
