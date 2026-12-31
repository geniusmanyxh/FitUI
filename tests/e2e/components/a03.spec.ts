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

test('BubbleList：向上加载历史 → loading → prepend 锚定原首条可见消息', async ({ page }) => {
  await page.goto('/demo/ai/bubble-list/history?theme=light')
  const panel = page.getByTestId('bubble-list-history')
  const log = panel.getByRole('log')
  const count = page.getByTestId('bubble-list-history-count')
  const following = page.getByTestId('bubble-list-history-following')
  await expect(panel).toBeVisible()
  await expect(panel.locator('.fit-ai-bubble-list__item')).toHaveCount(10)
  await expect(following).toHaveText('following')
  await expect
    .poll(() => log.evaluate((el) => el.scrollHeight - el.scrollTop - el.clientHeight))
    .toBeLessThanOrEqual(1)

  // 用户滚到顶部：暂停跟随并触发 load-history
  await log.evaluate((el) => {
    el.scrollTop = 0
  })
  await expect(following).toHaveText('paused')
  await expect(panel.locator('.fit-ai-bubble-list__history-loading')).toHaveText(
    '正在加载历史消息…',
  )
  await expect(panel.locator('.fit-ai-bubble-list__history')).toHaveAttribute('aria-busy', 'true')

  // 加载期间标记当前首条可见消息为锚点并记录其相对视口位置
  const first = panel.locator('.fit-ai-bubble-list__item').first()
  await first.evaluate((el) => el.setAttribute('data-a08-anchor', '1'))
  const anchorText = await first.textContent()
  const relativeTop = () =>
    panel.locator('[data-a08-anchor="1"]').evaluate((el) => {
      const scroller = el.closest('.fit-ai-bubble-list__scroll')!
      return el.getBoundingClientRect().top - scroller.getBoundingClientRect().top
    })
  const beforeTop = await relativeTop()

  // 加载完成：前插 10 条，稳定 key 复用锚点节点，视口位置保持不变，不误显示「新消息」
  await expect(count).toHaveText('20', { timeout: 5_000 })
  await expect(panel.locator('.fit-ai-bubble-list__item')).toHaveCount(20)
  await expect(panel.locator('.fit-ai-bubble-list__history-loading')).toHaveCount(0)
  await expect(panel.locator('.fit-ai-bubble-list__history-button')).toHaveText('加载更早消息')
  const anchor = panel.locator('[data-a08-anchor="1"]')
  await expect(anchor).toHaveCount(1)
  expect(await anchor.textContent()).toBe(anchorText)
  const afterTop = await relativeTop()
  expect(Math.abs(afterTop - beforeTop)).toBeLessThanOrEqual(3)
  expect(await log.evaluate((el) => el.scrollTop)).toBeGreaterThan(100)
  await expect(panel.getByRole('button', { name: '新消息' })).toHaveCount(0)
  await expect(following).toHaveText('paused')
})

test('BubbleList：历史加载失败提示与键盘重试恢复，加载按钮键盘可达', async ({ page }) => {
  await page.goto('/demo/ai/bubble-list/history?theme=light')
  const panel = page.getByTestId('bubble-list-history')
  const log = panel.getByRole('log')
  const count = page.getByTestId('bubble-list-history-count')
  const more = page.getByTestId('bubble-list-history-more')
  await expect(panel.locator('.fit-ai-bubble-list__item')).toHaveCount(10)

  const fail = page.getByTestId('bubble-list-history-fail')
  await fail.click()
  await expect(fail).toHaveAttribute('aria-pressed', 'true')
  await log.evaluate((el) => {
    el.scrollTop = 0
  })
  await expect(panel.locator('.fit-ai-bubble-list__history-loading')).toBeVisible()
  const alert = panel.locator('.fit-ai-bubble-list__history-error')
  await expect(alert).toHaveText('历史消息加载失败', { timeout: 5_000 })
  await expect(alert).toHaveAttribute('role', 'alert')
  const retry = panel.getByRole('button', { name: '重试加载历史消息' })
  await expect(retry).toBeVisible()
  await expect(count).toHaveText('10')

  // 键盘 Enter 重试：恢复 loading 并成功加载第一页
  await retry.focus()
  await expect(retry).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(panel.locator('.fit-ai-bubble-list__history-loading')).toBeVisible()
  await expect(count).toHaveText('20', { timeout: 5_000 })
  await expect(alert).toHaveCount(0)
  await expect(panel.locator('.fit-ai-bubble-list__history-button')).toHaveText('加载更早消息')
  await expect(more).toHaveText('yes')

  // 键盘触发加载按钮（preventScroll 聚焦避免聚焦滚动触发自动加载）：加载最后一页
  const loadBtn = panel.getByRole('button', { name: '加载更早消息' })
  await loadBtn.evaluate((el) => (el as HTMLElement).focus({ preventScroll: true }))
  await expect(loadBtn).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(panel.locator('.fit-ai-bubble-list__history-loading')).toBeVisible()
  await expect(count).toHaveText('30', { timeout: 5_000 })
  await expect(more).toHaveText('no')
  await expect(panel.locator('.fit-ai-bubble-list__history')).toHaveCount(0)
  await expect(panel.locator('.fit-ai-bubble-list__item')).toHaveCount(30)
})

test('BubbleList：上滚暂停后新消息按钮出现，键盘 Enter 回底恢复跟随', async ({ page }) => {
  await page.goto('/demo/ai/bubble-list/history?theme=light')
  const panel = page.getByTestId('bubble-list-history')
  const log = panel.getByRole('log')
  const following = page.getByTestId('bubble-list-history-following')
  const count = page.getByTestId('bubble-list-history-count')
  await expect(panel.locator('.fit-ai-bubble-list__item')).toHaveCount(10)
  await expect
    .poll(() => log.evaluate((el) => el.scrollHeight - el.scrollTop - el.clientHeight))
    .toBeLessThanOrEqual(1)

  await log.evaluate((el) => {
    el.scrollTop = Math.max(0, Math.floor((el.scrollHeight - el.clientHeight) / 3))
  })
  await expect(following).toHaveText('paused')
  const pausedTop = await log.evaluate((el) => el.scrollTop)

  await page.getByTestId('bubble-list-history-add').click()
  await expect(count).toHaveText('11')
  const newBtn = panel.getByRole('button', { name: '新消息' })
  await expect(newBtn).toBeVisible()
  expect(Math.abs((await log.evaluate((el) => el.scrollTop)) - pausedTop)).toBeLessThanOrEqual(1)

  await newBtn.focus()
  await expect(newBtn).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(newBtn).toHaveCount(0)
  await expect(following).toHaveText('following')
  await expect
    .poll(() => log.evaluate((el) => el.scrollHeight - el.scrollTop - el.clientHeight))
    .toBeLessThanOrEqual(1)
  await expect(panel.locator('.fit-ai-bubble-list__item').last()).toContainText('新消息 31')
})

test('BubbleList：大规模列表分批渲染按帧补全至全部且保持跟随', async ({ page }) => {
  await page.goto('/demo/ai/bubble-list/batch?theme=light')
  const panel = page.getByTestId('bubble-list-batch')
  const items = panel.locator('.fit-ai-bubble-list__item')
  const following = page.getByTestId('bubble-list-batch-following')
  const log = panel.getByRole('log')
  await expect(panel).toBeVisible()
  await expect(items).toHaveCount(240, { timeout: 10_000 })
  await expect(following).toHaveText('following')
  await expect
    .poll(() => log.evaluate((el) => el.scrollHeight - el.scrollTop - el.clientHeight))
    .toBeLessThanOrEqual(1)

  // MutationObserver 记录重新挂载后的条数变化：首批 30 → 逐帧补全 → 240
  await page.evaluate(() => {
    const root = document.querySelector('[data-testid="bubble-list-batch"]')!
    const w = window as unknown as {
      __a08BatchObserver?: MutationObserver
      __a08BatchCounts?: number[]
    }
    const counts: number[] = []
    const record = () => {
      const value = root.querySelectorAll('.fit-ai-bubble-list__item').length
      if (counts[counts.length - 1] !== value) counts.push(value)
    }
    const observer = new MutationObserver(record)
    observer.observe(root, { childList: true, subtree: true })
    w.__a08BatchObserver = observer
    w.__a08BatchCounts = counts
  })
  await page.getByTestId('bubble-list-batch-remount').click()
  await expect(items).toHaveCount(240, { timeout: 10_000 })
  const counts = await page.evaluate(() => {
    const w = window as unknown as {
      __a08BatchObserver?: MutationObserver
      __a08BatchCounts?: number[]
    }
    w.__a08BatchObserver?.disconnect()
    return w.__a08BatchCounts ?? []
  })
  const nonZero = counts.filter((value) => value > 0)
  expect(nonZero[0]).toBe(30)
  expect(nonZero.some((value) => value > 30 && value < 240)).toBe(true)
  expect(nonZero[nonZero.length - 1]).toBe(240)
  await expect
    .poll(() => log.evaluate((el) => el.scrollHeight - el.scrollTop - el.clientHeight))
    .toBeLessThanOrEqual(1)
})

test('BubbleList：历史加载示例暗色主题与窄视口不整体溢出', async ({ page }) => {
  await page.goto('/demo/ai/bubble-list/history?theme=dark')
  const panel = page.getByTestId('bubble-list-history')
  await expect(panel).toBeVisible()
  await expect(panel.locator('.fit-ai-bubble-list__item')).toHaveCount(10)
  const button = panel.locator('.fit-ai-bubble-list__history-button')
  await expect(button).toHaveCount(1)
  const colors = await button.evaluate((el) => {
    const style = getComputedStyle(el)
    return { bg: style.backgroundColor, color: style.color }
  })
  expect(colors.bg).not.toBe(colors.color)
  const overflow = await page.evaluate(() => ({
    x: document.documentElement.scrollWidth - window.innerWidth,
    y: document.documentElement.scrollHeight - window.innerHeight,
  }))
  expect(overflow.x).toBeLessThanOrEqual(1)
  expect(overflow.y).toBeLessThanOrEqual(1)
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
  // 模拟流按固定计时推进（pending 400ms + 每 60ms 一段）：WebKit 慢渲染下真实时间轮询
  // 加点击可能晚于最后一段。用 Playwright Clock 冻结时间后推进到 streaming 瞬态再停止，
  // 断言保持不变。
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') })
  await page.goto('/demo/ai/chat/full-chat?theme=light')
  const status = page.getByTestId('full-chat-status')
  const chat = page.getByTestId('full-chat')
  await expect(chat.locator('textarea')).toBeVisible()
  await page.clock.pauseAt(new Date('2026-01-01T01:00:00Z'))
  await chat.locator('textarea').fill('停止测试')
  await chat.locator('textarea').press('Enter')
  await expect(status).toHaveText('pending')
  await page.clock.runFor(450)
  await expect(status).toHaveText('streaming')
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
