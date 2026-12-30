import {
  disableAnimations,
  expect,
  expectAccessible,
  test,
} from '../../../internal/testing/src/playwright/index'

// A06 无障碍验收：playground 八个示例明暗两主题 axe 零 serious/critical 违规，
// 以及思考过程/工具调用语义断言（aria-expanded/aria-controls/live region/键盘/纯文本代码区）。
const demos = [
  ['thinking/basic', 'thinking-basic'],
  ['thinking/steps', 'thinking-steps'],
  ['thinking/collapsible', 'thinking-collapsible'],
  ['thinking/slots', 'thinking-slots'],
  ['tool-call/basic', 'tool-call-basic'],
  ['tool-call/status', 'tool-call-pending'],
  ['tool-call/collapsible', 'tool-call-collapsible'],
  ['tool-call/slots', 'tool-call-slots'],
] as const

for (const theme of ['light', 'dark'] as const) {
  for (const [demo, testid] of demos) {
    test(`${demo} ${theme} 无 serious/critical 无障碍违规`, async ({ page }) => {
      await page.goto(`/demo/ai/${demo}?theme=${theme}`)
      await expect(page.getByTestId(testid)).toBeVisible()
      await expectAccessible(page)
    })
  }
}

test('A06 语义断言：折叠按钮 aria 关联与键盘、live region、步骤列表、重试按钮与代码区可聚焦', async ({
  page,
}) => {
  await page.goto('/demo/ai/thinking/basic?theme=light')
  const thinking = page.getByTestId('thinking-basic')
  await expect(thinking).toHaveJSProperty('tagName', 'SECTION')
  await expect(thinking).toHaveAttribute('aria-label', '思考过程')
  const status = thinking.locator('.fit-ai-thinking__status')
  await expect(status).toHaveAttribute('role', 'status')
  await expect(status).toHaveAttribute('aria-live', 'polite')
  await expect(status).toHaveText('已完成')
  const toggle = thinking.locator('button.fit-ai-thinking__toggle')
  const panel = thinking.locator('.fit-ai-thinking__panel')
  const panelId = await panel.getAttribute('id')
  expect(panelId).toBeTruthy()
  await expect(toggle).toHaveAttribute('aria-controls', panelId ?? '')
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  await toggle.focus()
  await expect(toggle).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await expect(panel).toBeHidden()
  const minimal = page.getByTestId('thinking-minimal')
  await expect(minimal.locator('button')).toHaveCount(0)

  await page.goto('/demo/ai/thinking/steps?theme=light')
  const steps = page.getByTestId('thinking-steps')
  await expect(steps.locator('ol.fit-ai-thinking__steps')).toBeVisible()
  await expect(steps.locator('li.fit-ai-thinking__step')).toHaveCount(4)
  for (const icon of await steps.locator('.fit-ai-thinking__step-icon').all()) {
    await expect(icon).toHaveAttribute('aria-hidden', 'true')
  }
  await expect(steps.locator('.fit-ai-thinking__step-status')).toHaveText([
    '已完成',
    '思考中…',
    '等待中',
    '思考失败',
  ])

  await page.goto('/demo/ai/tool-call/basic?theme=light')
  const toolCall = page.getByTestId('tool-call-basic')
  await expect(toolCall).toHaveJSProperty('tagName', 'SECTION')
  await expect(toolCall).toHaveAttribute('aria-label', '工具调用 search_docs')
  const toolToggle = toolCall.locator('button.fit-ai-tool-call__toggle')
  const toolPanel = toolCall.locator('.fit-ai-tool-call__panel')
  const toolPanelId = await toolPanel.getAttribute('id')
  expect(toolPanelId).toBeTruthy()
  await expect(toolToggle).toHaveAttribute('aria-controls', toolPanelId ?? '')
  await expect(toolToggle).toHaveAttribute('aria-expanded', 'true')
  const codes = toolCall.locator('pre.fit-ai-tool-call__code')
  await expect(codes).toHaveCount(2)
  await expect(codes.nth(0)).toHaveAttribute('tabindex', '0')
  await codes.nth(0).focus()
  await expect(codes.nth(0)).toBeFocused()
  await toolToggle.focus()
  await page.keyboard.press('Enter')
  await expect(toolToggle).toHaveAttribute('aria-expanded', 'false')

  await page.goto('/demo/ai/tool-call/status?theme=light')
  const error = page.getByTestId('tool-call-error')
  await expect(error.locator('.fit-ai-tool-call__status')).toHaveAttribute('role', 'status')
  await expect(error.locator('.fit-ai-tool-call__status')).toHaveAttribute('aria-live', 'polite')
  await expect(error.locator('.fit-ai-tool-call__status')).toHaveText('执行失败')
  const retry = error.getByRole('button', { name: '重试' })
  await expect(retry).toBeVisible()
  await retry.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('tool-call-status-state')).toHaveText('retry:1')
  await expect(error.locator('button.fit-ai-tool-call__toggle')).toHaveAttribute(
    'aria-expanded',
    'true',
  )
  const errorCode = error.locator('.fit-ai-tool-call__code--error')
  await expect(errorCode).toHaveAttribute('tabindex', '0')
  await expect(errorCode.locator('code')).toHaveText('命令退出码 1：权限不足')
})

// 画廊侧（A06 分片）：baseURL 覆盖为 component-gallery 宿主，按分片限定扫描。
test.describe('画廊 A06 分片', () => {
  test.use({ baseURL: 'http://localhost:' + (process.env.FIT_GALLERY_TEST_PORT ?? 5310) })

  for (const theme of ['light', 'dark'] as const) {
    test(`画廊 ${theme} 无 serious/critical 无障碍违规`, async ({ page }) => {
      await page.goto(`/?theme=${theme}`)
      await disableAnimations(page)
      await expect(page.getByTestId('gallery-a06')).toBeVisible()
      await expectAccessible(page, { include: ['[data-testid="gallery-a06"]'] })
    })
  }
})
