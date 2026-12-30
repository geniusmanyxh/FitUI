import {
  disableAnimations,
  expect,
  expectAccessible,
  test,
} from '../../../internal/testing/src/playwright/index'

// A05 无障碍验收：playground 七个示例明暗两主题 axe 零 serious/critical 违规，
// 以及会话列表/欢迎区/推荐操作语义断言（aria-current/aria-expanded/重命名输入命名/禁用阻断）。
const demos = [
  ['conversations/basic', 'conversations-basic'],
  ['conversations/groups', 'conversations-groups'],
  ['conversations/rename', 'conversations-rename'],
  ['welcome/basic', 'welcome-basic'],
  ['welcome/slots', 'welcome-slots'],
  ['suggestion/basic', 'suggestion-basic'],
  ['suggestion/custom', 'suggestion-custom'],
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

test('A05 语义断言：会话导航/aria-current/分组折叠/重命名命名与键盘、欢迎区域、推荐操作禁用', async ({
  page,
}) => {
  await page.goto('/demo/ai/conversations/basic?theme=light')
  const conversations = page.getByTestId('conversations-basic')
  await expect(conversations).toHaveJSProperty('tagName', 'NAV')
  await expect(conversations).toHaveAttribute('aria-label', '历史会话')
  const first = conversations.locator('[data-conversation-id="c1"]')
  await expect(first).toHaveAttribute('aria-current', 'true')
  const secondConversation = conversations.locator('[data-conversation-id="c2"]')
  await secondConversation.focus()
  await page.keyboard.press('Enter')
  await expect(secondConversation).toHaveAttribute('aria-current', 'true')
  await expect(first).not.toHaveAttribute('aria-current', 'true')
  await expect(page.getByTestId('conversations-basic-state')).toHaveText('c2')
  const disabled = page.getByTestId('conversations-disabled')
  await expect(disabled).toHaveClass(/is-disabled/)
  for (const button of await disabled.locator('.fit-ai-conversations__item-main').all()) {
    await expect(button).toBeDisabled()
  }

  await page.goto('/demo/ai/conversations/groups?theme=light')
  const groups = page.getByTestId('conversations-groups')
  const toggles = groups.locator('.fit-ai-conversations__group-toggle')
  await expect(toggles).toHaveCount(3)
  const yesterday = toggles.filter({ hasText: '昨天' })
  await expect(yesterday).toHaveAttribute('aria-expanded', 'true')
  await yesterday.focus()
  await page.keyboard.press('Enter')
  await expect(yesterday).toHaveAttribute('aria-expanded', 'false')
  await expect(page.getByTestId('conversations-groups-toggle')).toHaveText('昨天:collapsed')
  await expect(groups.locator('.fit-ai-conversations__pinned-text')).toHaveText('已置顶')

  await page.goto('/demo/ai/conversations/rename?theme=light')
  const rename = page.getByTestId('conversations-rename')
  const renameButton = rename.getByRole('button', { name: '重命名 产品规划讨论' })
  await renameButton.click()
  const input = rename.locator('.fit-ai-conversations__rename-input')
  await expect(input).toBeFocused()
  await expect(input).toHaveAttribute('aria-label', '重命名 产品规划讨论')
  await input.fill('  ')
  await page.keyboard.press('Enter')
  await expect(input).toBeVisible()
  await expect(page.getByTestId('conversations-rename-state')).toHaveText('')
  await input.fill('辅助技术标题')
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('conversations-rename-state')).toHaveText('r1:辅助技术标题')
  await expect(rename.locator('[data-conversation-id="r1"]')).toBeFocused()

  await page.goto('/demo/ai/welcome/basic?theme=light')
  const welcome = page.getByTestId('welcome-basic')
  await expect(welcome).toHaveJSProperty('tagName', 'SECTION')
  await expect(welcome).toHaveAttribute('aria-label', '有什么可以帮你？')
  await expect(welcome.getByRole('heading', { level: 2, name: '有什么可以帮你？' })).toBeVisible()
  await expect(welcome.locator('.fit-ai-welcome__icon svg')).toHaveAttribute('aria-hidden', 'true')

  await page.goto('/demo/ai/welcome/slots?theme=light')
  const slots = page.getByTestId('welcome-slots')
  await expect(slots.getByRole('heading', { level: 2, name: '今天想聊些什么？' })).toBeVisible()
  const suggestion = slots.getByRole('button', { name: '总结一段长文 提炼关键结论与行动项' })
  await suggestion.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('welcome-slots-state')).toHaveText('w1')

  await page.goto('/demo/ai/suggestion/basic?theme=light')
  const suggestions = page.getByTestId('suggestion-basic')
  await expect(suggestions).toHaveAttribute('role', 'group')
  await expect(suggestions).toHaveAttribute('aria-label', '推荐操作')
  const disabledItem = suggestions.getByRole('button', { name: '润色文案' })
  await expect(disabledItem).toBeDisabled()
  const secondSuggestion = suggestions.getByRole('button', {
    name: '翻译成英文 保留专业术语',
  })
  await secondSuggestion.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('suggestion-basic-state')).toHaveText('s2')

  await page.goto('/demo/ai/suggestion/custom?theme=light')
  const custom = page.getByTestId('suggestion-custom')
  await expect(custom.getByRole('button', { name: '生成周报 汇总本周进展与风险' })).toBeVisible()
  const customDisabled = custom.locator('.fit-ai-suggestion__item.is-disabled')
  await expect(customDisabled).toBeDisabled()
})

// 画廊侧（A05 分片）：baseURL 覆盖为 component-gallery 宿主，按分片限定扫描。
test.describe('画廊 A05 分片', () => {
  test.use({ baseURL: 'http://localhost:' + (process.env.FIT_GALLERY_TEST_PORT ?? 5310) })

  for (const theme of ['light', 'dark'] as const) {
    test(`画廊 ${theme} 无 serious/critical 无障碍违规`, async ({ page }) => {
      await page.goto(`/?theme=${theme}`)
      await disableAnimations(page)
      await expect(page.getByTestId('gallery-a05')).toBeVisible()
      await expectAccessible(page, { include: ['[data-testid="gallery-a05"]'] })
    })
  }
})
