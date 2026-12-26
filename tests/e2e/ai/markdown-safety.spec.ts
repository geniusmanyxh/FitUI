import { expect, test } from '../../../internal/testing/src/playwright/index'

// Q02 Markdown 安全与按需高亮（经 full-chat 用户输入的真实组合链路）：
// html:false 转义原始 HTML（XSS 不执行）、链接协议白名单（javascript:/data: 拒绝）、
// shiki 仅 dynamic import 按需加载（纯文本零网络请求，代码块才拉取并高亮）。
// 与 a01（markdown 单组件安全演示）互补：本文件从会话输入侧验证跨组件不回归。

test('full-chat：用户输入原始 HTML 被转义，脚本/事件不执行', async ({ page }) => {
  await page.goto('/demo/ai/chat/full-chat?theme=light')
  const chat = page.getByTestId('full-chat')
  const status = page.getByTestId('full-chat-status')
  await expect(status).toBeVisible()
  const textarea = chat.locator('textarea')
  await textarea.fill(
    '<script>window.__q02Xss = 1</script><img src=x onerror="window.__q02Xss = 1"><div onclick="window.__q02Xss = 1">点我</div>',
  )
  await textarea.press('Enter')
  await expect(status).toHaveText('completed', { timeout: 10_000 })
  const userContent = chat
    .locator('.fit-ai-bubble-list__item')
    .nth(1)
    .locator('.fit-ai-bubble__content')
  // 原始 HTML 一律转义为字面文本：无 script/img/事件属性节点
  await expect(userContent.locator('script')).toHaveCount(0)
  await expect(userContent.locator('img')).toHaveCount(0)
  await expect(userContent.locator('[onclick], [onerror]')).toHaveCount(0)
  await expect(userContent).toContainText('<script>')
  await expect(userContent).toContainText('点我')
  // 点击字面文本所在气泡也不触发任何注入行为
  await userContent.click()
  expect(
    await page.evaluate(() => (window as unknown as { __q02Xss?: number }).__q02Xss),
  ).toBeUndefined()
})

test('full-chat：javascript:/data: 链接拒绝渲染，外链 rel/target 加固', async ({ page }) => {
  await page.goto('/demo/ai/chat/full-chat?theme=light')
  const chat = page.getByTestId('full-chat')
  const status = page.getByTestId('full-chat-status')
  await expect(status).toBeVisible()
  const textarea = chat.locator('textarea')
  await textarea.fill(
    '[危险](javascript:alert(1)) 与 [数据](data:text/html,evil) 及 [官网](https://example.com)',
  )
  await textarea.press('Enter')
  await expect(status).toHaveText('completed', { timeout: 10_000 })
  const userContent = chat
    .locator('.fit-ai-bubble-list__item')
    .nth(1)
    .locator('.fit-ai-bubble__content')
  // 危险协议链接不产出 a 节点（渲染为字面文本），仅安全外链一个 a
  const links = userContent.locator('a')
  await expect(links).toHaveCount(1)
  await expect(links.first()).toHaveAttribute('href', 'https://example.com')
  await expect(links.first()).toHaveAttribute('rel', 'noopener noreferrer')
  await expect(links.first()).toHaveAttribute('target', '_blank')
  await expect(userContent).toContainText('危险')
  await expect(userContent).toContainText('数据')
  // 全页不存在危险协议锚点
  expect(await page.locator('a[href^="javascript:"], a[href^="data:"]').count()).toBe(0)
})

test('full-chat：纯文本不加载 shiki，js 代码块按需加载并高亮', async ({ page }) => {
  const shikiRequests: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('shiki')) shikiRequests.push(request.url())
  })
  await page.goto('/demo/ai/chat/full-chat?theme=light')
  const chat = page.getByTestId('full-chat')
  const status = page.getByTestId('full-chat-status')
  await expect(status).toBeVisible()
  const textarea = chat.locator('textarea')

  // 纯文本消息（含初始 greeting）：零 shiki 网络请求
  await textarea.fill('你好世界')
  await textarea.press('Enter')
  await expect(status).toHaveText('completed', { timeout: 10_000 })
  expect(shikiRequests).toHaveLength(0)

  // js 代码块：触发 dynamic import('shiki')，语言归一化 js → javascript
  await textarea.fill('```js\nconst answer = 42\n```')
  await textarea.press('Enter')
  await expect(status).toHaveText('completed', { timeout: 10_000 })
  // 代码块在 user 气泡（倒数第二条）；末条为助手纯文本回复
  const codeContent = chat
    .locator('.fit-ai-bubble-list__item')
    .nth(-2)
    .locator('.fit-ai-bubble__content')
  const pre = codeContent.locator('pre[role="group"]')
  await expect(pre).toHaveAttribute('aria-label', 'javascript 代码块')
  await expect(pre).toHaveAttribute('tabindex', '0')
  // 高亮 token 落地（const → keyword，42 → number），shiki 请求已发出
  await expect(codeContent.locator('.fit-ai-markdown__token--keyword').first()).toBeVisible({
    timeout: 20_000,
  })
  expect(await codeContent.locator('.fit-ai-markdown__token--number').count()).toBeGreaterThan(0)
  expect(shikiRequests.length).toBeGreaterThan(0)
})
