import { expect, test } from '../../../internal/testing/src/playwright/index'

// A01 FitAiMarkdown/FitAiBubble e2e：打 playground 独立演示页（/demo/ai/<组件>/<示例>）。
// 覆盖渲染契约、安全（HTML 转义/协议中和）、shiki 懒加载网络断言、
// 流式增量（既有块 DOM 保留）、气泡角色/状态切换与明暗主题。

test('Markdown：排版渲染与外链契约', async ({ page }) => {
  await page.goto('/demo/ai/markdown/basic?theme=light')
  const md = page.getByTestId('markdown-basic')
  await expect(md.locator('h1')).toHaveText('回答标题')
  await expect(md.locator('strong')).toHaveText('加粗')
  await expect(md.locator('ul > li')).toHaveCount(3)
  await expect(md.locator('table th').first()).toHaveText('参数')
  await expect(md.locator('blockquote')).toBeVisible()
  const link = md.getByRole('link', { name: '外部链接' })
  await expect(link).toHaveAttribute('href', 'https://example.com')
  await expect(link).toHaveAttribute('target', '_blank')
  await expect(link).toHaveAttribute('rel', 'noopener noreferrer')
})

test('Markdown：安全——原始 HTML 转义、危险协议链接中和、不安全图片降级', async ({ page }) => {
  await page.goto('/demo/ai/markdown/security?theme=light')
  const md = page.getByTestId('markdown-security')
  await expect(md).toBeVisible()
  // 原始 HTML 不产生真实元素，以文本呈现
  await expect(md.locator('script')).toHaveCount(0)
  await expect(md.locator('img')).toHaveCount(0)
  await expect(md).toContainText("<script>alert('xss')</script>")
  await expect(md).toContainText('<img src=x onerror=alert(1)>')
  // javascript:/data: 链接被中和为纯文本
  await expect(md.locator('a')).toHaveCount(1)
  await expect(md).toContainText('javascript:alert(1)')
  await expect(md).toContainText('危险图片')
  // 安全外链保留完整契约
  const safe = md.getByRole('link', { name: 'https 链接' })
  await expect(safe).toHaveAttribute('href', 'https://example.com')
  await expect(safe).toHaveAttribute('rel', 'noopener noreferrer')
})

test('Markdown：代码块异步高亮与纯文本降级', async ({ page }) => {
  await page.goto('/demo/ai/markdown/code?theme=light')
  const md = page.getByTestId('markdown-code')
  await expect(md.locator('pre')).toHaveCount(3)
  // shiki 异步 chunk：等待 js 代码块 token 着色完成
  await expect(md.locator('.fit-ai-markdown__token--keyword').first()).toBeVisible()
  await expect(md.locator('.fit-ai-markdown__token--comment').first()).toBeVisible()
  await expect(md.locator('.fit-ai-markdown__token--function').first()).toBeVisible()
  // plaintext 代码块恒纯文本
  const plain = md.locator('pre').nth(2)
  await expect(plain).toContainText('纯文本代码块不触发高亮加载')
  await expect(plain.locator('.fit-ai-markdown__token--keyword')).toHaveCount(0)
  // 代码块可聚焦（横向溢出键盘滚动）且带可访问名
  await expect(md.locator('pre').first()).toHaveAttribute('aria-label', 'javascript 代码块')
})

test('Markdown：shiki 懒加载——无代码块页面不请求 shiki，有代码块才请求', async ({ page }) => {
  const shikiRequests: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('shiki')) shikiRequests.push(request.url())
  })
  // 无代码块页面（气泡矩阵 + 流式演示初始态）不加载 shiki
  await page.goto('/demo/ai/bubble/roles?theme=light')
  await expect(page.getByTestId('bubble-roles')).toBeVisible()
  await page.waitForLoadState('networkidle')
  await page.goto('/demo/ai/markdown/streaming?theme=light')
  await expect(page.getByTestId('markdown-streaming-start')).toBeVisible()
  await page.waitForLoadState('networkidle')
  expect(shikiRequests).toHaveLength(0)
  // 有受支持语言代码块的页面按需请求 shiki chunk
  await page.goto('/demo/ai/markdown/code?theme=light')
  await expect(
    page.getByTestId('markdown-code').locator('.fit-ai-markdown__token--keyword').first(),
  ).toBeVisible()
  expect(shikiRequests.length).toBeGreaterThan(0)
})

test('Markdown：流式增量——既有块 DOM 保留，代码块补全后异步高亮', async ({ page }) => {
  await page.goto('/demo/ai/markdown/streaming?theme=light')
  const md = page.getByTestId('markdown-streaming')
  await page.getByTestId('markdown-streaming-start').click()
  const firstBlock = md.locator('.fit-ai-markdown__block').first()
  await expect(firstBlock).toBeVisible()
  // 标记首个块 DOM 节点，流式结束后验证未被重建
  await firstBlock.evaluate((el) => el.setAttribute('data-first-block', 'kept'))
  await expect(md).toContainText('输出完成', { timeout: 20000 })
  await expect(md.locator('.fit-ai-markdown__block').first()).toHaveAttribute(
    'data-first-block',
    'kept',
  )
  // 流式补全后的 js 代码块异步高亮
  await expect(md.locator('.fit-ai-markdown__token--number').first()).toBeVisible()
  await expect(page.getByTestId('markdown-streaming-start')).toBeEnabled()
})

test('Bubble：角色方位、列表语义、头像可访问名与状态呈现', async ({ page }) => {
  await page.goto('/demo/ai/bubble/roles?theme=light')
  const list = page.getByTestId('bubble-roles')
  await expect(list.locator('> li')).toHaveCount(7)
  const bubbles = list.locator('.fit-ai-bubble')
  await expect(bubbles.nth(0)).toHaveClass(/fit-ai-bubble--system/)
  await expect(bubbles.nth(1)).toHaveClass(/fit-ai-bubble--user/)
  await expect(bubbles.nth(2)).toHaveClass(/fit-ai-bubble--assistant/)
  // 头像可访问名 + 默认名称
  await expect(bubbles.nth(1).getByRole('img', { name: '用户头像' })).toBeVisible()
  await expect(bubbles.nth(2).getByRole('img', { name: '助手头像' })).toBeVisible()
  await expect(bubbles.nth(2).locator('.fit-ai-bubble__name')).toHaveText('助手')
  // 内容默认经 Markdown 渲染
  await expect(bubbles.nth(1).locator('.fit-ai-markdown strong')).toHaveText('FitUI')
  await expect(bubbles.nth(2).locator('.fit-ai-markdown ul > li')).toHaveCount(2)
  // 状态：pending 占位 / streaming 光标 / error、cancelled 语义提示
  await expect(bubbles.nth(3).locator('.fit-ai-bubble__placeholder')).toBeVisible()
  await expect(bubbles.nth(3).locator('.fit-ai-markdown')).toHaveCount(0)
  await expect(bubbles.nth(3).getByRole('status')).toHaveText('等待响应…')
  await expect(bubbles.nth(4).locator('.fit-ai-bubble__cursor')).toBeVisible()
  await expect(bubbles.nth(4).getByRole('status')).toHaveText('正在生成…')
  await expect(bubbles.nth(5).locator('.fit-ai-bubble__status--error')).toHaveText('生成失败')
  await expect(bubbles.nth(6).locator('.fit-ai-bubble__status--cancelled')).toHaveText('已取消生成')
  // completed：live region 常驻但为空且收起（is-empty），不重建节点
  const completedStatus = bubbles.nth(2).locator('.fit-ai-bubble__status')
  await expect(completedStatus).toHaveCount(1)
  await expect(completedStatus).toHaveText('')
  await expect(completedStatus).toHaveClass(/is-empty/)
})

test('Bubble：流式状态切换 pending → streaming → completed / error / cancelled', async ({
  page,
}) => {
  await page.goto('/demo/ai/bubble/streaming?theme=light')
  const bubble = page.getByTestId('bubble-streaming')
  await expect(bubble).toHaveClass(/is-pending/)
  await page.getByTestId('bubble-streaming-start').click()
  await expect(bubble).toHaveClass(/is-streaming/)
  await expect(bubble.locator('.fit-ai-bubble__cursor')).toBeVisible()
  await expect(bubble).toHaveClass(/is-completed/, { timeout: 20000 })
  await expect(bubble.locator('.fit-ai-bubble__cursor')).toHaveCount(0)
  // live region 常驻：完成后仅清空文本并收起（is-empty）
  await expect(bubble.locator('.fit-ai-bubble__status')).toHaveText('')
  await expect(bubble.locator('.fit-ai-bubble__status')).toHaveClass(/is-empty/)
  await expect(bubble).toContainText('完成后状态提示消失')
  // 失败结局
  await page.getByTestId('bubble-streaming-error').click()
  await expect(bubble).toHaveClass(/is-error/, { timeout: 20000 })
  await expect(bubble.getByRole('status')).toHaveText('生成失败')
  // 取消结局
  await page.getByTestId('bubble-streaming-cancel').click()
  await expect(bubble).toHaveClass(/is-cancelled/, { timeout: 20000 })
  await expect(bubble.getByRole('status')).toHaveText('已取消生成')
})

test('Bubble：avatar/name/default 插槽自定义', async ({ page }) => {
  await page.goto('/demo/ai/bubble/slots?theme=light')
  const demo = page.getByTestId('bubble-slots')
  const first = demo.locator('.fit-ai-bubble').first()
  await expect(first.getByRole('img', { name: '自定义助手头像' })).toBeVisible()
  await expect(first.locator('.fit-ai-bubble__name')).toHaveText('小 Fit')
  await expect(first.locator('.fit-ai-markdown')).toHaveCount(0)
  await expect(first.locator('.fit-ai-bubble__content strong')).toHaveText('不走 Markdown')
  const second = demo.locator('.fit-ai-bubble').nth(1)
  await expect(second.locator('.fit-ai-bubble__name')).toHaveText('访客')
  await expect(second.locator('.fit-ai-markdown strong')).toHaveText('Markdown')
})

test('明暗主题：气泡与高亮配色随 data-fit-theme 切换', async ({ page }) => {
  await page.goto('/demo/ai/bubble/roles?theme=light')
  const content = page.getByTestId('bubble-roles').locator('.fit-ai-bubble__content').nth(2)
  const lightBg = await content.evaluate((el) => getComputedStyle(el).backgroundColor)
  await page.goto('/demo/ai/markdown/code?theme=light')
  const token = page
    .getByTestId('markdown-code')
    .locator('.fit-ai-markdown__token--keyword')
    .first()
  await expect(token).toBeVisible()
  const lightColor = await token.evaluate((el) => getComputedStyle(el).color)
  await page.goto('/demo/ai/bubble/roles?theme=dark')
  const darkBg = await page
    .getByTestId('bubble-roles')
    .locator('.fit-ai-bubble__content')
    .nth(2)
    .evaluate((el) => getComputedStyle(el).backgroundColor)
  expect(darkBg).not.toBe(lightBg)
  await page.goto('/demo/ai/markdown/code?theme=dark')
  const darkToken = page
    .getByTestId('markdown-code')
    .locator('.fit-ai-markdown__token--keyword')
    .first()
  await expect(darkToken).toBeVisible()
  const darkColor = await darkToken.evaluate((el) => getComputedStyle(el).color)
  expect(darkColor).not.toBe(lightColor)
})
