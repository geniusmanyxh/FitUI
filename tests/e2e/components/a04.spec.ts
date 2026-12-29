import { expect, test } from '../../../internal/testing/src/playwright/index'

// A04 消息级辅助组件 e2e：打 playground 独立演示页（/demo/ai/<dir>/<example>）。
// 覆盖 FitAiActions（复制/重试/反馈/自定义/禁用/键盘/剪贴板失败）、
// FitAiSources（安全 URL/事件/max 折叠/危险协议降级）、
// FitAiAttachments（缩略图/回退/状态/移除/危险 URL/禁用）与明暗主题/移动端溢出。

const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAGUlEQVR4nGPgL8v7TwlmGDVg1IBRA4aLAQBrPvIQoRTfDQAAAABJRU5ErkJggg==',
  'base64',
)

test.beforeEach(async ({ page, context, browserName }) => {
  if (browserName === 'chromium') {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  } else {
    await page.addInitScript(() => {
      const texts: string[] = []
      ;(window as unknown as { __copiedTexts: string[] }).__copiedTexts = texts
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: {
          writeText: (text: string) => {
            texts.push(text)
            return Promise.resolve()
          },
        },
      })
    })
  }
})

async function expectNoHorizontalOverflow(page: {
  evaluate: (fn: () => number) => Promise<number>
}) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  )
  expect(overflow).toBeLessThanOrEqual(1)
}

test('Actions：复制成功/状态恢复、重试、反馈切换与取消、尺寸/禁用/仅反馈', async ({
  page,
  browserName,
}) => {
  await page.goto('/demo/ai/actions/basic?theme=light')
  const basic = page.getByTestId('actions-basic')
  await expect(basic).toBeVisible()
  await expect(basic).toHaveAttribute('role', 'group')
  await expect(basic).toHaveAttribute('aria-label', '基础消息操作')

  // 复制成功：状态文案 + 剪贴板文本 + 约 1.8s 后恢复
  await basic.getByRole('button', { name: '复制' }).click()
  await expect(page.getByTestId('actions-basic-state')).toHaveText('copy:true')
  const status = basic.locator('.fit-ai-actions__status')
  await expect(status).toHaveAttribute('role', 'status')
  await expect(status).toHaveAttribute('aria-live', 'polite')
  await expect(status).toHaveText('已复制')
  const copied =
    browserName === 'chromium'
      ? await page.evaluate(() => navigator.clipboard.readText())
      : await page.evaluate(() => {
          const texts = (window as unknown as { __copiedTexts: string[] }).__copiedTexts
          return texts[texts.length - 1] ?? ''
        })
  expect(copied).toContain('FitUI 2.0')
  await expect(status).toHaveText('', { timeout: 4_000 })

  // 重试 + 键盘可达（Enter）
  const retry = basic.getByRole('button', { name: '重试' })
  await retry.focus()
  await expect(retry).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('actions-basic-state')).toHaveText('retry')

  // 反馈：选中/取消/切换
  const like = basic.getByRole('button', { name: '赞' })
  const dislike = basic.getByRole('button', { name: '踩' })
  await expect(like).toHaveAttribute('aria-pressed', 'false')
  await like.click()
  await expect(like).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByTestId('actions-basic-state')).toHaveText('feedback:up')
  await like.click()
  await expect(like).toHaveAttribute('aria-pressed', 'false')
  await expect(page.getByTestId('actions-basic-state')).toHaveText('feedback:none')
  await dislike.click()
  await expect(dislike).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByTestId('actions-basic-state')).toHaveText('feedback:down')

  // 尺寸/禁用/仅反馈
  await expect(page.getByTestId('actions-sm')).toHaveClass(/fit-ai-actions--sm/)
  await expect(page.getByTestId('actions-lg')).toHaveClass(/fit-ai-actions--lg/)
  const disabled = page.getByTestId('actions-disabled')
  await expect(disabled).toHaveClass(/is-disabled/)
  for (const name of ['复制', '重试', '赞', '踩']) {
    await expect(disabled.getByRole('button', { name })).toBeDisabled()
  }
  const feedbackOnly = page.getByTestId('actions-feedback-only')
  await expect(feedbackOnly.getByRole('button')).toHaveCount(2)
  await expect(feedbackOnly.getByRole('button', { name: '复制' })).toHaveCount(0)
  await expect(feedbackOnly.getByRole('button', { name: '重试' })).toHaveCount(0)
  await expectNoHorizontalOverflow(page)
})

test('Actions：剪贴板失败与不可用时 emit ok=false 且不抛错', async ({ page }) => {
  await page.goto('/demo/ai/actions/basic?theme=light')
  const basic = page.getByTestId('actions-basic')
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: () => Promise.reject(new Error('denied')) },
    })
  })
  await basic.getByRole('button', { name: '复制' }).click()
  await expect(page.getByTestId('actions-basic-state')).toHaveText('copy:false')
  await expect(basic.locator('.fit-ai-actions__status')).toHaveText('复制失败')

  await page.goto('/demo/ai/actions/basic?theme=light')
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined })
  })
  const basic2 = page.getByTestId('actions-basic')
  await basic2.getByRole('button', { name: '复制' }).click()
  await expect(page.getByTestId('actions-basic-state')).toHaveText('copy:false')
  await expect(basic2.locator('.fit-ai-actions__status')).toHaveText('复制失败')
})

test('Actions：反馈示例 v-model:feedback 与预设选中态', async ({ page }) => {
  await page.goto('/demo/ai/actions/feedback?theme=light')
  const target = page.getByTestId('actions-feedback')
  const preset = page.getByTestId('actions-feedback-preset')
  await expect(page.getByTestId('actions-feedback-value')).toHaveText('none')
  await expect(preset.getByRole('button', { name: '赞' })).toHaveAttribute('aria-pressed', 'true')
  await expect(preset.getByRole('button', { name: '踩' })).toHaveAttribute('aria-pressed', 'false')

  await target.getByRole('button', { name: '赞' }).click()
  await expect(page.getByTestId('actions-feedback-value')).toHaveText('up')
  await expect(page.getByTestId('actions-feedback-state')).toHaveText('up')
  await target.getByRole('button', { name: '赞' }).click()
  await expect(page.getByTestId('actions-feedback-value')).toHaveText('none')
  await expect(page.getByTestId('actions-feedback-state')).toHaveText('null')
  await target.getByRole('button', { name: '踩' }).click()
  await expect(page.getByTestId('actions-feedback-value')).toHaveText('down')

  await preset.getByRole('button', { name: '踩' }).click()
  await expect(preset.getByRole('button', { name: '赞' })).toHaveAttribute('aria-pressed', 'false')
  await expect(preset.getByRole('button', { name: '踩' })).toHaveAttribute('aria-pressed', 'true')
  await preset.getByRole('button', { name: '踩' }).click()
  await expect(preset.getByRole('button', { name: '踩' })).toHaveAttribute('aria-pressed', 'false')
})

test('Actions：自定义操作（danger/disabled）与默认插槽禁用联动', async ({ page }) => {
  await page.goto('/demo/ai/actions/custom?theme=light')
  const target = page.getByTestId('actions-custom')
  await expect(page.getByTestId('actions-custom-state')).toHaveText('')
  await target.getByRole('button', { name: '分享' }).click()
  await expect(page.getByTestId('actions-custom-state')).toHaveText('share')
  const danger = target.getByRole('button', { name: '删除' })
  await expect(danger).toHaveClass(/is-danger/)
  await danger.click()
  await expect(page.getByTestId('actions-custom-state')).toHaveText('delete')
  await expect(target.getByRole('button', { name: '导出' })).toBeDisabled()
  await page.getByTestId('actions-custom-slot').click()
  await expect(page.getByTestId('actions-custom-state')).toHaveText('slot')

  await page.getByTestId('actions-custom-disabled').check()
  await expect(target).toHaveClass(/is-disabled/)
  await expect(target.getByRole('button', { name: '分享' })).toBeDisabled()
  await expect(page.getByTestId('actions-custom-slot')).toBeDisabled()
  await page.getByTestId('actions-custom-disabled').uncheck()
  await expect(target.getByRole('button', { name: '分享' })).toBeEnabled()
  await expect(page.getByTestId('actions-custom-slot')).toBeEnabled()
})

test('Sources：列表语义、安全链接属性与 source-click 事件', async ({ page }) => {
  await page.goto('/demo/ai/sources/basic?theme=light')
  const target = page.getByTestId('sources-basic')
  await expect(target).toHaveAttribute('role', 'group')
  await expect(target).toHaveAttribute('aria-label', '参考来源')
  await expect(target.locator('ol.fit-ai-sources__list > li')).toHaveCount(3)
  await expect(target.locator('.fit-ai-sources__index')).toHaveText(['1', '2', '3'])
  const links = target.getByRole('link')
  await expect(links).toHaveCount(2)
  await expect(links.nth(0)).toHaveAttribute('href', 'https://example.com/design-system')
  await expect(links.nth(0)).toHaveAttribute('target', '_blank')
  await expect(links.nth(0)).toHaveAttribute('rel', 'noopener noreferrer')
  await expect(links.nth(1)).toHaveAttribute('href', '/guide/vapor')
  await expect(target.getByRole('button', { name: '站内知识库条目（无外链）' })).toBeVisible()

  await page.evaluate(() => {
    document.addEventListener('click', (event) => event.preventDefault())
  })
  await links.nth(0).click()
  await expect(page.getByTestId('sources-basic-state')).toHaveText('s1')
  await target.getByRole('button', { name: '站内知识库条目（无外链）' }).click()
  await expect(page.getByTestId('sources-basic-state')).toHaveText('s3')
  await expectNoHorizontalOverflow(page)
})

test('Sources：rich 示例站点/摘要与 max 折叠展开（键盘可达）', async ({ page }) => {
  await page.goto('/demo/ai/sources/rich?theme=light')
  const target = page.getByTestId('sources-rich')
  await expect(target.locator('.fit-ai-sources__item')).toHaveCount(2)
  await expect(target.locator('.fit-ai-sources__site').first()).toHaveText('fit-ui.dev')
  await expect(target.locator('.fit-ai-sources__snippet').first()).toContainText('Beta.3')
  await expect(target.getByRole('button', { name: '展开其余 2 条来源' })).toBeVisible()
  const toggle = target.locator('button.fit-ai-sources__toggle')
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await toggle.click()
  await expect(target.locator('.fit-ai-sources__item')).toHaveCount(4)
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  await expect(toggle).toHaveText('收起来源')
  // 键盘收起
  await toggle.focus()
  await page.keyboard.press('Enter')
  await expect(target.locator('.fit-ai-sources__item')).toHaveCount(2)
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')

  await page.evaluate(() => {
    document.addEventListener('click', (event) => event.preventDefault())
  })
  await toggle.click()
  await target.getByRole('link', { name: 'Vue 3.6 Vapor 渲染指南' }).click()
  await expect(page.getByTestId('sources-rich-state')).toHaveText('r3')
})

test('Sources：危险 URL 降级为按钮，不渲染危险 href 且仅触发事件', async ({ page }) => {
  await page.goto('/demo/ai/sources/unsafe-url?theme=light')
  const target = page.getByTestId('sources-unsafe')
  await expect(target.getByRole('link')).toHaveCount(2)
  const hrefs = await target
    .locator('a')
    .evaluateAll((anchors) => anchors.map((anchor) => anchor.getAttribute('href')))
  expect(hrefs).toEqual(['https://example.com/safe', '/guide/introduction'])
  const triggers = target.locator('button.fit-ai-sources__trigger')
  await expect(triggers).toHaveCount(3)
  await expect(target.locator('button.fit-ai-sources__trigger.is-unsafe')).toHaveCount(2)
  await expect(target.locator('a[href^="javascript"]')).toHaveCount(0)
  await expect(target.locator('a[href^="data"]')).toHaveCount(0)
  await expect(target.locator('a[href*="//evil"]')).toHaveCount(0)
  await target.getByRole('button', { name: '危险 javascript: 协议' }).click()
  await expect(page.getByTestId('sources-unsafe-state')).toHaveText('u2')
  await target.getByRole('button', { name: '无链接来源（仅事件）' }).click()
  await expect(page.getByTestId('sources-unsafe-state')).toHaveText('u5')
  await expectNoHorizontalOverflow(page)
})

test('Attachments：缩略图/大小格式化/选择/尺寸/禁用', async ({ page }) => {
  await page.route('**/media/**', (route) =>
    route.fulfill({ status: 200, contentType: 'image/png', body: TINY_PNG }),
  )
  await page.goto('/demo/ai/attachments/basic?theme=light')
  const target = page.getByTestId('attachments-basic')
  await expect(target).toHaveAttribute('role', 'group')
  await expect(target).toHaveAttribute('aria-label', '基础附件')
  const items = target.locator('.fit-ai-attachments__item')
  await expect(items).toHaveCount(3)
  const img = items.nth(0).locator('img.fit-ai-attachments__thumb')
  await expect(img).toBeVisible()
  await expect(img).toHaveAttribute('alt', '产品截图.png')
  await expect(items.nth(0).locator('.fit-ai-attachments__size')).toHaveText('200 KB')
  await expect(items.nth(1).locator('.fit-ai-attachments__size')).toHaveText('2.5 MB')
  await expect(items.nth(2).locator('.fit-ai-attachments__size')).toHaveText('50 KB')

  await items.nth(1).getByRole('button', { name: '需求文档.pdf' }).click()
  await expect(page.getByTestId('attachments-basic-state')).toHaveText('a2')
  await expect(page.getByTestId('attachments-sm')).toHaveClass(/fit-ai-attachments--sm/)
  await expect(page.getByTestId('attachments-lg')).toHaveClass(/fit-ai-attachments--lg/)
  const disabled = page.getByTestId('attachments-disabled')
  await expect(disabled).toHaveClass(/is-disabled/)
  await expect(disabled.getByRole('button', { name: '产品截图.png' })).toBeDisabled()
  await expectNoHorizontalOverflow(page)
})

test('Attachments：图片加载失败回退文件图标且不破版', async ({ page }) => {
  await page.route('**/media/**', (route) => route.fulfill({ status: 404, body: 'not found' }))
  await page.goto('/demo/ai/attachments/basic?theme=light')
  const target = page.getByTestId('attachments-basic')
  const first = target.locator('.fit-ai-attachments__item').first()
  await expect(first.locator('img')).toHaveCount(0)
  await expect(first.locator('.fit-ai-attachments__icon')).toBeVisible()
  await expect(first.locator('.fit-ai-attachments__name')).toHaveText('产品截图.png')
  await expect(first.locator('.fit-ai-attachments__size')).toHaveText('200 KB')
  await expectNoHorizontalOverflow(page)
})

test('Attachments：状态呈现（pending/uploading/done/error）与危险 URL', async ({ page }) => {
  await page.route('**/media/**', (route) =>
    route.fulfill({ status: 200, contentType: 'image/png', body: TINY_PNG }),
  )
  await page.goto('/demo/ai/attachments/status?theme=light')
  const target = page.getByTestId('attachments-status')
  const items = target.locator('.fit-ai-attachments__item')
  await expect(items).toHaveCount(5)
  await expect(items.nth(0)).toHaveClass(/is-pending/)
  await expect(items.nth(0).locator('.fit-ai-attachments__status')).toHaveText('等待上传')
  await expect(items.nth(1)).toHaveClass(/is-uploading/)
  await expect(items.nth(1)).toHaveAttribute('aria-busy', 'true')
  await expect(items.nth(1).locator('.fit-ai-attachments__spinner')).toBeVisible()
  await expect(items.nth(1).locator('.fit-ai-attachments__status')).toHaveText('上传中…')
  await expect(items.nth(2)).toHaveClass(/is-done/)
  await expect(items.nth(2).locator('.fit-ai-attachments__status')).toHaveCount(0)
  await expect(items.nth(2)).not.toHaveAttribute('aria-busy', 'true')
  await expect(items.nth(3)).toHaveClass(/is-error/)
  await expect(items.nth(3).locator('.fit-ai-attachments__status')).toHaveText('上传失败')
  await expect(items.nth(3).locator('.fit-ai-attachments__status')).toHaveAttribute(
    'role',
    'status',
  )
  // 危险 URL 项不渲染 img/href
  await expect(items.nth(4)).toHaveClass(/is-error/)
  await expect(items.nth(4).locator('img')).toHaveCount(0)
  await expect(target.locator('a')).toHaveCount(0)
  await expect(target.locator('img')).toHaveCount(1)
})

test('Attachments：removable 移除、aria-label 含文件名、disabled 阻断', async ({ page }) => {
  await page.route('**/media/**', (route) =>
    route.fulfill({ status: 200, contentType: 'image/png', body: TINY_PNG }),
  )
  await page.goto('/demo/ai/attachments/removable?theme=light')
  const target = page.getByTestId('attachments-removable')
  const items = target.locator('.fit-ai-attachments__item')
  await expect(items).toHaveCount(3)
  const removeFirst = target.getByRole('button', { name: '移除 季度报告.pdf' })
  await expect(removeFirst).toBeVisible()
  await removeFirst.click()
  await expect(items).toHaveCount(2)
  await expect(page.getByTestId('attachments-removable-state')).toHaveText('r1')
  await expect(target.locator('.fit-ai-attachments__name').first()).toHaveText('封面图.png')

  const disabled = page.getByTestId('attachments-removable-disabled')
  const disabledRemove = disabled.getByRole('button', { name: '移除 季度报告.pdf' })
  await expect(disabledRemove).toBeDisabled()
  await disabledRemove.click({ force: true })
  await expect(page.getByTestId('attachments-removable-state')).toHaveText('r1')
  await expect(disabled.locator('.fit-ai-attachments__item')).toHaveCount(3)
  await expectNoHorizontalOverflow(page)
})

test('明暗主题：三组件暗色语义色生效且移动端不横向溢出', async ({ page }) => {
  await page.goto('/demo/ai/actions/basic?theme=dark')
  const actions = page.getByTestId('actions-basic')
  await expect(actions).toBeVisible()
  expect(
    await actions
      .getByRole('button', { name: '重试' })
      .evaluate((el) => getComputedStyle(el).color),
  ).toBe('rgb(161, 177, 175)')
  await expectNoHorizontalOverflow(page)

  await page.goto('/demo/ai/sources/rich?theme=dark')
  const sources = page.getByTestId('sources-rich')
  await expect(sources).toBeVisible()
  expect(
    await sources
      .getByRole('link', { name: 'FitUI 2.0 全面重构与多智能体协同开发计划' })
      .evaluate((el) => getComputedStyle(el).color),
  ).toBe('rgb(45, 212, 191)')
  await expectNoHorizontalOverflow(page)

  await page.goto('/demo/ai/attachments/basic?theme=dark')
  const attachments = page.getByTestId('attachments-basic')
  await expect(attachments).toBeVisible()
  expect(
    await attachments
      .locator('.fit-ai-attachments__name')
      .first()
      .evaluate((el) => getComputedStyle(el).color),
  ).toBe('rgb(232, 239, 238)')
  await expectNoHorizontalOverflow(page)
})
