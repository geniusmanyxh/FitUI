import { expect, test } from '../../../internal/testing/src/playwright/index'

// A06 思考过程/工具调用组件 e2e：打 playground 独立演示页（/demo/ai/<dir>/<example>）。
// 覆盖 FitAiThinking（默认/受控折叠/键盘/steps 状态/插槽/最小渲染）、
// FitAiToolCall（标题与工具名/四种状态/错误重试/长内容滚动/插槽/最小渲染）、
// 明暗主题、reduced-motion 与移动端溢出。

async function expectNoHorizontalOverflow(page: {
  evaluate: (fn: () => number) => Promise<number>
}) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  )
  expect(overflow).toBeLessThanOrEqual(1)
}

test('Thinking 基础：默认标题/状态/用时、受控折叠、键盘、最小渲染与 running 默认展开', async ({
  page,
}) => {
  await page.goto('/demo/ai/thinking/basic?theme=light')
  const target = page.getByTestId('thinking-basic')
  await expect(target).toBeVisible()
  expect(await target.evaluate((el) => el.tagName)).toBe('SECTION')
  await expect(target).toHaveAttribute('aria-label', '思考过程')
  await expect(target).toHaveClass(/is-done/)
  await expect(target).toHaveClass(/is-open/)
  await expect(target.locator('.fit-ai-thinking__title')).toHaveText('思考过程')
  await expect(target.locator('.fit-ai-thinking__duration')).toHaveText('用时 1.2 秒')
  await expect(target.locator('.fit-ai-thinking__status')).toHaveText('已完成')
  await expect(target.locator('.fit-ai-thinking__status')).toHaveAttribute('role', 'status')
  await expect(target.locator('.fit-ai-thinking__status')).toHaveAttribute('aria-live', 'polite')
  await expect(target.locator('.fit-ai-thinking__content')).toHaveText(
    '先确认需求边界，再梳理组件契约与示例结构，最后核对测试与文档。',
  )

  const toggle = target.locator('button.fit-ai-thinking__toggle')
  const panel = target.locator('.fit-ai-thinking__panel')
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  const panelId = await panel.getAttribute('id')
  expect(panelId).toBeTruthy()
  await expect(toggle).toHaveAttribute('aria-controls', panelId ?? '')
  await expect(panel).toBeVisible()

  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await expect(panel).toBeHidden()
  await expect(page.getByTestId('thinking-basic-state')).toHaveText('toggle:false')

  await toggle.focus()
  await expect(toggle).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  await expect(panel).toBeVisible()
  await expect(page.getByTestId('thinking-basic-state')).toHaveText('toggle:true')

  const running = page.getByTestId('thinking-running')
  await expect(running).toHaveClass(/is-running/)
  await expect(running.locator('.fit-ai-thinking__status')).toHaveText('思考中…')
  await expect(
    running.locator('.fit-ai-thinking__indicator .fit-ai-thinking__spinner'),
  ).toBeVisible()
  await expect(running.locator('button.fit-ai-thinking__toggle')).toHaveAttribute(
    'aria-expanded',
    'true',
  )
  await expect(running.locator('.fit-ai-thinking__panel')).toBeVisible()

  const minimal = page.getByTestId('thinking-minimal')
  await expect(minimal).toBeVisible()
  await expect(minimal.locator('button')).toHaveCount(0)
  await expect(minimal.locator('.fit-ai-thinking__panel')).toHaveCount(0)
  await expect(minimal.locator('.fit-ai-thinking__title')).toHaveText('思考过程')
  await expect(minimal.locator('.fit-ai-thinking__status')).toHaveText('已完成')
  await expectNoHorizontalOverflow(page)
})

test('Thinking 步骤：状态图标与文案、缺省继承状态、折叠展开', async ({ page }) => {
  await page.goto('/demo/ai/thinking/steps?theme=light')
  const target = page.getByTestId('thinking-steps')
  await expect(target).toBeVisible()
  await expect(target).toHaveClass(/is-running/)
  await expect(target.locator('button.fit-ai-thinking__toggle')).toHaveAttribute(
    'aria-expanded',
    'true',
  )
  await expect(target.locator('.fit-ai-thinking__content')).toContainText('不包含隐藏推理内容')
  await expect(target.locator('.fit-ai-thinking__duration')).toHaveText('用时 2.5 秒')
  const steps = target.locator('.fit-ai-thinking__step')
  await expect(steps).toHaveCount(4)
  await expect(target.locator('ol.fit-ai-thinking__steps li')).toHaveCount(4)
  await expect(steps.locator('.fit-ai-thinking__step-label')).toHaveText([
    '理解问题与约束',
    '检索公开资料',
    '整理回答结构',
    '校验引用来源',
  ])
  await expect(steps.locator('.fit-ai-thinking__step-status')).toHaveText([
    '已完成',
    '思考中…',
    '等待中',
    '思考失败',
  ])
  await expect(steps.nth(0)).toHaveClass(/is-done/)
  await expect(steps.nth(1)).toHaveClass(/is-running/)
  await expect(steps.nth(2)).toHaveClass(/is-pending/)
  await expect(steps.nth(3)).toHaveClass(/is-error/)
  await expect(steps.nth(1).locator('.fit-ai-thinking__spinner')).toBeVisible()
  await expect(steps.nth(0).locator('.fit-ai-thinking__spinner')).toHaveCount(0)
  for (const icon of await steps.locator('.fit-ai-thinking__step-icon').all()) {
    await expect(icon).toHaveAttribute('aria-hidden', 'true')
  }

  const inherited = page.getByTestId('thinking-steps-inherited')
  const inheritedToggle = inherited.locator('button.fit-ai-thinking__toggle')
  await expect(inheritedToggle).toHaveAttribute('aria-expanded', 'false')
  await expect(inherited.locator('.fit-ai-thinking__panel')).toBeHidden()
  await expect(inherited.locator('.fit-ai-thinking__duration')).toHaveText('用时 0.8 秒')
  await inheritedToggle.click()
  await expect(inheritedToggle).toHaveAttribute('aria-expanded', 'true')
  await expect(inherited.locator('.fit-ai-thinking__step-status')).toHaveText(['已完成', '已完成'])
  await expect(inherited.locator('.fit-ai-thinking__step.is-done')).toHaveCount(2)
  await expectNoHorizontalOverflow(page)
})

test('Thinking 受控折叠与状态切换：v-model:open 与 status 驱动指示器/播报', async ({ page }) => {
  await page.goto('/demo/ai/thinking/collapsible?theme=light')
  const target = page.getByTestId('thinking-collapsible')
  const toggle = target.locator('button.fit-ai-thinking__toggle')
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await expect(target.locator('.fit-ai-thinking__panel')).toBeHidden()
  await expect(page.getByTestId('thinking-collapsible-state')).toHaveText('|false')

  await page.getByTestId('thinking-collapsible-external').click()
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  await expect(target.locator('.fit-ai-thinking__panel')).toBeVisible()
  await expect(page.getByTestId('thinking-collapsible-state')).toHaveText('|true')

  await page.getByTestId('thinking-collapsible-status-running').click()
  await expect(target).toHaveClass(/is-running/)
  await expect(target.locator('.fit-ai-thinking__status')).toHaveText('思考中…')
  await expect(
    target.locator('.fit-ai-thinking__indicator .fit-ai-thinking__spinner'),
  ).toBeVisible()
  await page.getByTestId('thinking-collapsible-status-error').click()
  await expect(target).toHaveClass(/is-error/)
  await expect(target.locator('.fit-ai-thinking__status')).toHaveText('思考失败')
  await page.getByTestId('thinking-collapsible-status-pending').click()
  await expect(target.locator('.fit-ai-thinking__status')).toHaveText('等待中')
  await page.getByTestId('thinking-collapsible-status-done').click()
  await expect(target.locator('.fit-ai-thinking__status')).toHaveText('已完成')

  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await expect(page.getByTestId('thinking-collapsible-state')).toHaveText('toggle:false|false')
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByTestId('thinking-collapsible-state')).toHaveText('toggle:true|true')
  await expectNoHorizontalOverflow(page)
})

test('Thinking 插槽：title/status/default 替换内容并保持 aria 名称', async ({ page }) => {
  await page.goto('/demo/ai/thinking/slots?theme=light')
  const target = page.getByTestId('thinking-slots')
  await expect(target).toHaveAttribute('aria-label', '插槽自定义')
  await expect(target.locator('.fit-ai-thinking__title')).toHaveText('插槽自定义 · running')
  await expect(page.getByTestId('thinking-slots-title')).toHaveText('插槽自定义 · running')
  await expect(page.getByTestId('thinking-slots-status')).toHaveText('自定义状态：running')
  await expect(target.locator('.fit-ai-thinking__status')).toHaveAttribute('role', 'status')
  await expect(page.getByTestId('thinking-slots-summary')).toHaveText(
    '自定义摘要（running）：2 个步骤',
  )
  await expect(target.locator('.thinking-slots-example__list li')).toHaveText([
    '自定义步骤一',
    '自定义步骤二',
  ])
  await expect(target.locator('.fit-ai-thinking__content')).toHaveCount(0)
  await expect(target.locator('.fit-ai-thinking__steps')).toHaveCount(0)
  const toggle = target.locator('button.fit-ai-thinking__toggle')
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await expect(target.locator('.fit-ai-thinking__panel')).toBeHidden()
  await expectNoHorizontalOverflow(page)
})

test('ToolCall 基础：标题/工具名/状态/参数结果等宽纯文本与折叠键盘', async ({ page }) => {
  await page.goto('/demo/ai/tool-call/basic?theme=light')
  const target = page.getByTestId('tool-call-basic')
  await expect(target).toBeVisible()
  expect(await target.evaluate((el) => el.tagName)).toBe('SECTION')
  await expect(target).toHaveAttribute('aria-label', '工具调用 search_docs')
  await expect(target).toHaveClass(/is-success/)
  await expect(target).toHaveClass(/is-open/)
  await expect(target.locator('.fit-ai-tool-call__title')).toHaveText('搜索文档')
  await expect(target.locator('.fit-ai-tool-call__name')).toHaveText('search_docs')
  await expect(target.locator('.fit-ai-tool-call__status')).toHaveText('执行成功')
  await expect(target.locator('.fit-ai-tool-call__status')).toHaveAttribute('role', 'status')
  await expect(target.locator('.fit-ai-tool-call__status')).toHaveAttribute('aria-live', 'polite')

  const toggle = target.locator('button.fit-ai-tool-call__toggle')
  const panel = target.locator('.fit-ai-tool-call__panel')
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  const panelId = await panel.getAttribute('id')
  expect(panelId).toBeTruthy()
  await expect(toggle).toHaveAttribute('aria-controls', panelId ?? '')
  await expect(panel).toBeVisible()
  await expect(target.locator('.fit-ai-tool-call__section-label')).toHaveText(['参数', '结果'])
  const codes = target.locator('pre.fit-ai-tool-call__code')
  await expect(codes).toHaveCount(2)
  await expect(codes.nth(0)).toHaveAttribute('tabindex', '0')
  expect(
    await codes
      .nth(0)
      .locator('code')
      .evaluate((el) => el.textContent),
  ).toBe(JSON.stringify({ query: 'FitUI Vapor 组件', limit: 3 }, null, 2))
  expect(
    await codes
      .nth(1)
      .locator('code')
      .evaluate((el) => el.textContent),
  ).toBe(JSON.stringify({ total: 2, items: ['FitAiThinking', 'FitAiToolCall'] }, null, 2))
  const fontFamily = await codes.nth(0).evaluate((el) => getComputedStyle(el).fontFamily)
  expect(fontFamily).toContain('ui-monospace')
  expect(fontFamily).toContain('monospace')

  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await expect(panel).toBeHidden()
  await expect(page.getByTestId('tool-call-basic-state')).toHaveText('toggle:false')
  await toggle.focus()
  await expect(toggle).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  await expect(panel).toBeVisible()
  await expect(page.getByTestId('tool-call-basic-state')).toHaveText('toggle:true')

  const minimal = page.getByTestId('tool-call-minimal')
  await expect(minimal).toBeVisible()
  await expect(minimal).toHaveAttribute('aria-label', '工具调用 get_weather')
  await expect(minimal.locator('button')).toHaveCount(0)
  await expect(minimal.locator('.fit-ai-tool-call__panel')).toHaveCount(0)
  await expect(minimal.locator('.fit-ai-tool-call__title')).toHaveText('get_weather')
  await expect(minimal.locator('.fit-ai-tool-call__status')).toHaveText('等待执行')
  await expectNoHorizontalOverflow(page)
})

test('ToolCall 四种状态：可访问文本、error 默认展开与重试事件', async ({ page }) => {
  await page.goto('/demo/ai/tool-call/status?theme=light')
  const pending = page.getByTestId('tool-call-pending')
  await expect(pending).toHaveClass(/is-pending/)
  await expect(pending.locator('.fit-ai-tool-call__status')).toHaveText('等待执行')
  await expect(pending.locator('button')).toHaveCount(0)
  await expect(pending.locator('.fit-ai-tool-call__panel')).toHaveCount(0)

  const running = page.getByTestId('tool-call-running')
  await expect(running).toHaveClass(/is-running/)
  await expect(running.locator('.fit-ai-tool-call__status')).toHaveText('执行中…')
  await expect(running.locator('.fit-ai-tool-call__icon .fit-ai-tool-call__spinner')).toBeVisible()
  await expect(running.locator('button.fit-ai-tool-call__toggle')).toHaveAttribute(
    'aria-expanded',
    'false',
  )
  await expect(running.locator('.fit-ai-tool-call__panel')).toBeHidden()

  const success = page.getByTestId('tool-call-success')
  await expect(success).toHaveClass(/is-success/)
  await expect(success.locator('.fit-ai-tool-call__status')).toHaveText('执行成功')
  await expect(success.locator('.fit-ai-tool-call__title')).toHaveText('读取配置文件')
  await expect(success.locator('.fit-ai-tool-call__name')).toHaveText('read_file')
  await expect(success.locator('button.fit-ai-tool-call__toggle')).toHaveAttribute(
    'aria-expanded',
    'false',
  )
  await expect(success.locator('.fit-ai-tool-call__retry')).toHaveCount(0)

  const error = page.getByTestId('tool-call-error')
  await expect(error).toHaveClass(/is-error/)
  await expect(error.locator('.fit-ai-tool-call__status')).toHaveText('执行失败')
  const errorToggle = error.locator('button.fit-ai-tool-call__toggle')
  await expect(errorToggle).toHaveAttribute('aria-expanded', 'true')
  await expect(error.locator('.fit-ai-tool-call__panel')).toBeVisible()
  await expect(
    error.locator('.fit-ai-tool-call__section--error .fit-ai-tool-call__section-label'),
  ).toHaveText('错误')
  expect(
    await error.locator('.fit-ai-tool-call__code--error code').evaluate((el) => el.textContent),
  ).toBe('命令退出码 1：权限不足')
  const retry = error.locator('.fit-ai-tool-call__retry')
  await expect(retry).toHaveText('重试')
  await retry.click()
  await expect(page.getByTestId('tool-call-status-state')).toHaveText('retry:1')
  await retry.click()
  await expect(page.getByTestId('tool-call-status-state')).toHaveText('retry:2')

  await errorToggle.click()
  await expect(errorToggle).toHaveAttribute('aria-expanded', 'false')
  await expect(error.locator('.fit-ai-tool-call__panel')).toBeHidden()
  await expect(retry).toBeVisible()
  await expectNoHorizontalOverflow(page)
})

test('ToolCall 受控折叠与长内容滚动', async ({ page }) => {
  await page.goto('/demo/ai/tool-call/collapsible?theme=light')
  const target = page.getByTestId('tool-call-collapsible')
  const toggle = target.locator('button.fit-ai-tool-call__toggle')
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await expect(target.locator('.fit-ai-tool-call__panel')).toBeHidden()
  await expect(page.getByTestId('tool-call-collapsible-state')).toHaveText('|false')

  await page.getByTestId('tool-call-collapsible-external').click()
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  await expect(target.locator('.fit-ai-tool-call__panel')).toBeVisible()
  await expect(page.getByTestId('tool-call-collapsible-state')).toHaveText('|true')

  const resultCode = target.locator('pre.fit-ai-tool-call__code').nth(1)
  await expect(resultCode).toHaveAttribute('tabindex', '0')
  const metrics = await resultCode.evaluate((el) => {
    const style = getComputedStyle(el)
    return {
      overflowY: style.overflowY,
      maxHeight: style.maxHeight,
      scrollHeight: el.scrollHeight,
      clientHeight: el.clientHeight,
    }
  })
  expect(metrics.overflowY).toBe('auto')
  expect(metrics.maxHeight).toBe('240px')
  expect(metrics.scrollHeight).toBeGreaterThan(metrics.clientHeight)

  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await expect(page.getByTestId('tool-call-collapsible-state')).toHaveText('toggle:false|false')
  await page.getByTestId('tool-call-collapsible-external').click()
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByTestId('tool-call-collapsible-state')).toHaveText('toggle:false|true')
  await expectNoHorizontalOverflow(page)
})

test('ToolCall 插槽：icon/arguments/result/actions 与 retry 回调', async ({ page }) => {
  await page.goto('/demo/ai/tool-call/slots?theme=light')
  const target = page.getByTestId('tool-call-slots')
  await expect(target).toHaveAttribute('aria-label', '工具调用 custom_tool')
  await expect(page.getByTestId('tool-call-slots-icon')).toHaveText('★error')
  await expect(page.getByTestId('tool-call-slots-args')).toHaveText('custom_tool:参数原文')
  await expect(page.getByTestId('tool-call-slots-result')).toHaveText('error:结果原文')
  await expect(target.locator('pre.fit-ai-tool-call__code')).toHaveCount(1)
  expect(
    await target.locator('.fit-ai-tool-call__code--error code').evaluate((el) => el.textContent),
  ).toBe('默认错误原文')
  const customAction = page.getByTestId('tool-call-slots-action')
  await expect(customAction).toHaveText('自定义操作：error')
  await expect(target.locator('.fit-ai-tool-call__retry')).toHaveText('重试')
  await customAction.click()
  await expect(page.getByTestId('tool-call-slots-state')).toHaveText('retry')
  await expectNoHorizontalOverflow(page)
})

test('reduced-motion：running 旋转动画默认播放、偏好减少动态效果时关闭', async ({ page }) => {
  await page.goto('/demo/ai/thinking/steps?theme=light')
  const thinkingSpinner = page
    .getByTestId('thinking-steps')
    .locator('.fit-ai-thinking__step.is-running .fit-ai-thinking__spinner')
  await expect(thinkingSpinner).toBeVisible()
  expect(await thinkingSpinner.evaluate((el) => getComputedStyle(el).animationName)).not.toBe(
    'none',
  )

  await page.goto('/demo/ai/tool-call/status?theme=light')
  const toolSpinner = page
    .getByTestId('tool-call-running')
    .locator('.fit-ai-tool-call__icon .fit-ai-tool-call__spinner')
  expect(await toolSpinner.evaluate((el) => getComputedStyle(el).animationName)).not.toBe('none')

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/demo/ai/thinking/steps?theme=light')
  expect(
    await page
      .getByTestId('thinking-steps')
      .locator('.fit-ai-thinking__step.is-running .fit-ai-thinking__spinner')
      .evaluate((el) => getComputedStyle(el).animationName),
  ).toBe('none')
  await page.goto('/demo/ai/tool-call/status?theme=light')
  expect(
    await page
      .getByTestId('tool-call-running')
      .locator('.fit-ai-tool-call__icon .fit-ai-tool-call__spinner')
      .evaluate((el) => getComputedStyle(el).animationName),
  ).toBe('none')
  await page.emulateMedia({ reducedMotion: null })
})

test('明暗主题：新组件暗色语义色生效且移动端不横向溢出', async ({ page }) => {
  await page.goto('/demo/ai/thinking/steps?theme=dark')
  const thinking = page.getByTestId('thinking-steps')
  await expect(thinking).toBeVisible()
  expect(await thinking.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(
    'rgb(25, 30, 33)',
  )
  expect(
    await thinking.locator('.fit-ai-thinking__title').evaluate((el) => getComputedStyle(el).color),
  ).toBe('rgb(232, 239, 238)')
  expect(
    await thinking.locator('.fit-ai-thinking__status').evaluate((el) => getComputedStyle(el).color),
  ).toBe('rgb(45, 212, 191)')
  await expectNoHorizontalOverflow(page)

  await page.goto('/demo/ai/tool-call/basic?theme=dark')
  const toolCall = page.getByTestId('tool-call-basic')
  await expect(toolCall).toBeVisible()
  expect(await toolCall.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(
    'rgb(25, 30, 33)',
  )
  const code = toolCall.locator('pre.fit-ai-tool-call__code').first()
  expect(await code.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgb(16, 20, 22)')
  expect(await code.evaluate((el) => getComputedStyle(el).color)).toBe('rgb(232, 239, 238)')
  await expectNoHorizontalOverflow(page)
})
