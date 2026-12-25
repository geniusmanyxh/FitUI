import { expect, test } from '../../../internal/testing/src/playwright/index'
import { CHUNK_TEXTS, FULL_REPLY, openFullChat, timerSnapshot } from './helpers'

// Q02 AI 流式更新（计划 13.4 场景 12）：page.clock 精确推进 full-chat 模拟流时间线，
// 断言逐段增量的精确累积文本、稳定 key 不重建节点、停止/取消/错误/卸载四路径
// 内容保留语义与悬空计时器归零（O-4 范式的浏览器侧证据）。
// 与 a03.spec 的状态序列断言互补：本文件聚焦增量粒度、DOM 身份与计时器生命周期。

test('full-chat 流式全链路：逐段精确增量、稳定 key 与计时器归零', async ({ page }) => {
  const { chat, status, textarea, base } = await openFullChat(page)
  await textarea.fill('流式测试')
  await textarea.press('Enter')
  await expect(status).toHaveText('pending')
  const items = chat.locator('.fit-ai-bubble-list__item')
  await expect(items).toHaveCount(3)
  const last = items.last()
  await expect(last.locator('.fit-ai-bubble__status')).toHaveText('等待响应…')

  // t400：仅第 1 段，streaming 态 + 光标 + role=status 播报
  await page.clock.runFor(400)
  const content = last.locator('.fit-ai-bubble__content')
  await expect(content).toHaveText(CHUNK_TEXTS[0])
  await expect(last.locator('.fit-ai-bubble')).toHaveClass(/is-streaming/)
  await expect(last.locator('.fit-ai-bubble__cursor')).toBeVisible()
  await expect(last.locator('.fit-ai-bubble__status')).toHaveText('正在生成…')

  // 给末条 li 打身份标记：稳定 key 下增量不得重建节点
  await last.evaluate((el) => el.setAttribute('data-q02-mark', '1'))

  // t460..t700：每 60ms 恰一段增量，精确累积文本（非一次性输出）
  for (let i = 1; i < CHUNK_TEXTS.length; i++) {
    await page.clock.runFor(60)
    await expect(content).toHaveText(CHUNK_TEXTS[i])
  }

  // t760：completed，光标消失，节点身份保持，无悬空计时器
  await page.clock.runFor(60)
  await expect(status).toHaveText('completed')
  await expect(content).toHaveText(FULL_REPLY)
  await expect(last.locator('.fit-ai-bubble__cursor')).toHaveCount(0)
  await expect(last).toHaveAttribute('data-q02-mark', '1')
  await expect(chat.getByRole('button', { name: '发送' })).toBeVisible()
  expect((await timerSnapshot(page, base)).dangling).toEqual([])
})

test('full-chat streaming 期停止：内容保留、计时器清理且不再推进', async ({ page }) => {
  const { chat, status, textarea, base } = await openFullChat(page)
  await textarea.fill('停止测试')
  await textarea.press('Enter')
  // t460：已产出前 2 段
  await page.clock.runFor(460)
  const last = chat.locator('.fit-ai-bubble-list__item').last()
  const content = last.locator('.fit-ai-bubble__content')
  await expect(content).toHaveText('你好，我是')
  await chat.getByRole('button', { name: '停止生成' }).click()
  await expect(status).toHaveText('cancelled')
  await expect(content).toHaveText('你好，我是')
  await expect(last.locator('.fit-ai-bubble__status')).toHaveText('已取消生成')
  // 推进 5s：内容不再变化、无计时器复活
  await page.clock.runFor(5000)
  await expect(status).toHaveText('cancelled')
  await expect(content).toHaveText('你好，我是')
  expect((await timerSnapshot(page, base)).dangling).toEqual([])
  await expect(chat.getByRole('button', { name: '发送' })).toBeVisible()
})

test('full-chat 错误保留已产出内容，重试可完整恢复', async ({ page }) => {
  const { chat, status, textarea, base } = await openFullChat(page)
  await page.getByTestId('full-chat-fail-next').click()
  await expect(page.getByTestId('full-chat-fail-next')).toHaveAttribute('aria-pressed', 'true')
  await textarea.fill('错误测试')
  await textarea.press('Enter')
  // t580：第 4 段（index 3）抛错 → error，前 3 段保留
  await page.clock.runFor(580)
  await expect(status).toHaveText('error')
  const last = chat.locator('.fit-ai-bubble-list__item').last()
  await expect(last.locator('.fit-ai-bubble__content')).toHaveText('你好，我是 Fit 助手')
  await expect(last.locator('.fit-ai-bubble__status')).toHaveText('生成失败')
  expect((await timerSnapshot(page, base)).dangling).toEqual([])

  // 重试：fail-next 已自动复位，完整链路恢复
  await textarea.fill('重试')
  await textarea.press('Enter')
  await page.clock.runFor(760)
  await expect(status).toHaveText('completed')
  await expect(
    chat.locator('.fit-ai-bubble-list__item').last().locator('.fit-ai-bubble__content'),
  ).toHaveText(FULL_REPLY)
  await page.clock.runFor(5000)
  expect((await timerSnapshot(page, base)).dangling).toEqual([])
})

test('full-chat pending 期取消：空内容 cancelled 且无悬空计时器', async ({ page }) => {
  const { chat, status, textarea, base } = await openFullChat(page)
  await textarea.fill('取消测试')
  await textarea.press('Enter')
  await expect(status).toHaveText('pending')
  // 时钟未推进即停止：delay(400) 被 clearTimeout，无任何增量产出
  await chat.getByRole('button', { name: '停止生成' }).click()
  await expect(status).toHaveText('cancelled')
  const content = chat
    .locator('.fit-ai-bubble-list__item')
    .last()
    .locator('.fit-ai-bubble__content')
  await expect(content).toHaveText('')
  await page.clock.runFor(5000)
  await expect(status).toHaveText('cancelled')
  await expect(content).toHaveText('')
  expect((await timerSnapshot(page, base)).dangling).toEqual([])
  await expect(chat.getByRole('button', { name: '发送' })).toBeVisible()
})

test('full-chat 卸载清理：返回首页 abort 流，无计时器残留与内容复活', async ({ page }) => {
  const { chat, status, textarea, base } = await openFullChat(page)
  await textarea.fill('卸载测试')
  await textarea.press('Enter')
  await page.clock.runFor(460)
  await expect(status).toHaveText('streaming')
  // streaming 中必有悬空 delay 计时器
  expect((await timerSnapshot(page, base)).dangling.length).toBeGreaterThan(0)
  // SPA 返回首页触发演示卸载 → onUnmounted abort → clearTimeout
  await page.getByRole('link', { name: '返回首页' }).click()
  await expect(chat).toHaveCount(0)
  expect((await timerSnapshot(page, base)).dangling).toEqual([])
  // 推进 5s：无复活（演示不重新出现、无新计时器悬空）
  await page.clock.runFor(5000)
  await expect(chat).toHaveCount(0)
  expect((await timerSnapshot(page, base)).dangling).toEqual([])
})
