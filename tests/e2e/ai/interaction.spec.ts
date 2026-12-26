import { expect, test } from '../../../internal/testing/src/playwright/index'
import { FULL_REPLY } from './helpers'

// Q02 AI 发送与停止（计划 13.4 场景 13）跨组件交互：full-chat 组合链路上的
// Enter/Shift+Enter、IME 双守卫、上滚暂停/「新消息」回底、暗色长文/宽代码块溢出、
// 暗色全链路与明暗气泡配色差异。真实计时（瞬态用 50ms 密集轮询，A03 教训）。
// 与 a02（Sender 单组件）/a03（full-chat 状态序列）互补：本文件聚焦组合链路交互。

test('full-chat：Enter 发送、Shift+Enter 换行（组合链路）', async ({ page }) => {
  await page.goto('/demo/ai/chat/full-chat?theme=light')
  const chat = page.getByTestId('full-chat')
  const status = page.getByTestId('full-chat-status')
  await expect(status).toBeVisible()
  const textarea = chat.locator('textarea')
  const items = chat.locator('.fit-ai-bubble-list__item')
  await textarea.fill('第一行')
  await textarea.press('Shift+Enter')
  await textarea.pressSequentially('第二行')
  // Shift+Enter 不发送：仅初始 greeting 一条
  await expect(items).toHaveCount(1)
  await expect(textarea).toHaveValue('第一行\n第二行')
  await textarea.press('Enter')
  // Enter 发送：greeting + user + assistant 三条，user 气泡含两行，输入清空
  await expect(items).toHaveCount(3)
  const userContent = items.nth(1).locator('.fit-ai-bubble__content')
  await expect(userContent).toContainText('第一行')
  await expect(userContent).toContainText('第二行')
  await expect(textarea).toHaveValue('')
  await expect(status).toHaveText('completed', { timeout: 10_000 })
})

test('full-chat：中文输入法组合期 Enter 不发送，compositionend 后可发送', async ({ page }) => {
  await page.goto('/demo/ai/chat/full-chat?theme=light')
  const chat = page.getByTestId('full-chat')
  const status = page.getByTestId('full-chat-status')
  await expect(status).toBeVisible()
  const textarea = chat.locator('textarea')
  const items = chat.locator('.fit-ai-bubble-list__item')
  await textarea.focus()
  // a02 注入范式：组合期 input(isComposing) 不更新 model，Enter(isComposing) 不发送
  await textarea.evaluate((el) => {
    el.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }))
    ;(el as HTMLTextAreaElement).value = '你'
    el.dispatchEvent(new InputEvent('input', { bubbles: true, data: '你', isComposing: true }))
    el.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, isComposing: true }),
    )
  })
  await expect(items).toHaveCount(1)
  await textarea.evaluate((el) => {
    el.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: '你' }))
  })
  // compositionend 一次性提交 model 后可正常发送
  await expect(textarea).toHaveValue('你')
  await textarea.press('Enter')
  await expect(items).toHaveCount(3)
  await expect(items.nth(1).locator('.fit-ai-bubble__content')).toContainText('你')
  await expect(status).toHaveText('completed', { timeout: 10_000 })
})

test('full-chat：上滚暂停跟随 → 新消息提示 → 点击回底恢复自动跟随', async ({ page }) => {
  await page.goto('/demo/ai/chat/full-chat?theme=light')
  const chat = page.getByTestId('full-chat')
  const status = page.getByTestId('full-chat-status')
  await expect(status).toBeVisible()
  const log = chat.getByRole('log')
  const textarea = chat.locator('textarea')
  const distance = () => log.evaluate((el) => el.scrollHeight - el.scrollTop - el.clientHeight)

  // 长消息撑高消息区并等完成，随后主动上滚暂停跟随
  await textarea.fill('长消息'.repeat(120))
  await textarea.press('Enter')
  await expect(status).toHaveText('completed', { timeout: 10_000 })
  await log.evaluate((el) => {
    el.scrollTop = 0
  })
  // 等两帧确保 scroll 事件已处理（跟随状态机已暂停）
  await log.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  )

  // 暂停期间再发送：不拉底，出现「新消息」按钮
  await textarea.fill('第二条消息')
  await textarea.press('Enter')
  const newBtn = chat.getByRole('button', { name: '新消息' })
  await expect(newBtn).toBeVisible()
  expect(await log.evaluate((el) => el.scrollTop)).toBeLessThanOrEqual(1)

  // 点击回底：恢复跟随，流式增量继续自动落底
  await newBtn.click()
  await expect(newBtn).toBeHidden()
  await expect.poll(distance).toBeLessThanOrEqual(1)
  await expect(status).toHaveText('completed', { timeout: 10_000 })
  await expect.poll(distance).toBeLessThanOrEqual(1)
})

test('full-chat：暗色长文与宽代码块容器内滚动，页面不整体溢出', async ({ page }) => {
  await page.goto('/demo/ai/chat/full-chat?theme=dark')
  const chat = page.getByTestId('full-chat')
  const status = page.getByTestId('full-chat-status')
  await expect(status).toBeVisible()
  const log = chat.getByRole('log')
  const textarea = chat.locator('textarea')

  await textarea.fill('长消息'.repeat(120))
  await textarea.press('Enter')
  await expect(status).toHaveText('completed', { timeout: 10_000 })
  // 300 字符不可断行宽代码块：pre 自身横向滚动，不撑破页面
  await textarea.fill('```js\nconst long = "' + 'x'.repeat(300) + '"\n```')
  await textarea.press('Enter')
  await expect(status).toHaveText('completed', { timeout: 10_000 })
  const pre = chat.locator('.fit-ai-markdown__pre').last()
  await expect(pre).toBeVisible()
  expect(await pre.evaluate((el) => getComputedStyle(el).overflowX)).toBe('auto')
  expect(await log.evaluate((el) => getComputedStyle(el).overflowY)).toBe('auto')
  // 页面不整体溢出（纵横两向，全视口含 mobile-390）
  const overflow = await page.evaluate(() => ({
    y: document.documentElement.scrollHeight - window.innerHeight,
    x: document.documentElement.scrollWidth - window.innerWidth,
  }))
  expect(overflow.y).toBeLessThanOrEqual(1)
  expect(overflow.x).toBeLessThanOrEqual(1)
})

test('full-chat：暗色全链路完成，assistant 气泡明暗配色不同', async ({ page }) => {
  const bgOf = async () => {
    const content = page
      .getByTestId('full-chat')
      .locator('.fit-ai-bubble--assistant .fit-ai-bubble__content')
      .last()
    return content.evaluate((el) => getComputedStyle(el).backgroundColor)
  }

  await page.goto('/demo/ai/chat/full-chat?theme=dark')
  const status = page.getByTestId('full-chat-status')
  await expect(status).toBeVisible()
  const textarea = page.getByTestId('full-chat').locator('textarea')
  await textarea.fill('暗色测试')
  await textarea.press('Enter')
  // 50ms 密集轮询捕捉 ~370ms streaming 瞬态（默认退避会跳过）
  await expect
    .poll(() => status.textContent(), { timeout: 5_000, intervals: [50] })
    .toBe('streaming')
  await expect(status).toHaveText('completed', { timeout: 10_000 })
  await expect(
    page.getByTestId('full-chat').locator('.fit-ai-bubble-list__item').last(),
  ).toContainText(FULL_REPLY)
  const darkBg = await bgOf()

  await page.goto('/demo/ai/chat/full-chat?theme=light')
  await expect(status).toBeVisible()
  await page.getByTestId('full-chat').locator('textarea').fill('明色测试')
  await page.getByTestId('full-chat').locator('textarea').press('Enter')
  await expect(status).toHaveText('completed', { timeout: 10_000 })
  const lightBg = await bgOf()
  // 气泡背景走语义 tokens：明暗主题解析出不同 computed 色值
  expect(darkBg).not.toBe(lightBg)
})
