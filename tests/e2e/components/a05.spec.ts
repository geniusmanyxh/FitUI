import { expect, test } from '../../../internal/testing/src/playwright/index'

// A05 会话/欢迎/推荐组件 e2e：打 playground 独立演示页（/demo/ai/<dir>/<example>）。
// 覆盖 FitAiConversations（切换/键盘/分组折叠/置顶/重命名 Enter/Esc/失焦/空标题/禁用）、
// FitAiWelcome（默认与覆盖文案/插槽/推荐入口）、FitAiSuggestion（点击/键盘/禁用/尺寸/插槽/空态）
// 与明暗主题/移动端溢出。

async function expectNoHorizontalOverflow(page: {
  evaluate: (fn: () => number) => Promise<number>
}) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  )
  expect(overflow).toBeLessThanOrEqual(1)
}

test('Conversations 基础：切换、键盘、长标题省略与禁用', async ({ page }) => {
  await page.goto('/demo/ai/conversations/basic?theme=light')
  const target = page.getByTestId('conversations-basic')
  await expect(target).toBeVisible()
  expect(await target.evaluate((el) => el.tagName)).toBe('NAV')
  await expect(target).toHaveAttribute('aria-label', '历史会话')
  await expect(target.locator('.fit-ai-conversations__item-main')).toHaveCount(4)
  await expect(target.locator('[data-conversation-id="c1"]')).toHaveAttribute(
    'aria-current',
    'true',
  )
  await expect(page.getByTestId('conversations-basic-state')).toHaveText('c1')

  await target.locator('[data-conversation-id="c2"]').click()
  await expect(target.locator('[data-conversation-id="c2"]')).toHaveAttribute(
    'aria-current',
    'true',
  )
  await expect(target.locator('[data-conversation-id="c1"]')).not.toHaveAttribute(
    'aria-current',
    'true',
  )
  await expect(page.getByTestId('conversations-basic-state')).toHaveText('c2')

  const longItem = target.locator('[data-conversation-id="c4"]')
  await expect(longItem).toHaveAttribute(
    'title',
    '一个非常非常长的会话标题用于验证截断省略与 title 属性完整展示',
  )
  const ellipsis = await longItem.locator('.fit-ai-conversations__title').evaluate((el) => {
    const style = getComputedStyle(el)
    return {
      overflow: style.overflow,
      textOverflow: style.textOverflow,
      whiteSpace: style.whiteSpace,
    }
  })
  expect(ellipsis).toEqual({ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' })

  const third = target.locator('[data-conversation-id="c3"]')
  await third.focus()
  await expect(third).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(third).toHaveAttribute('aria-current', 'true')
  await expect(page.getByTestId('conversations-basic-state')).toHaveText('c3')

  const disabled = page.getByTestId('conversations-disabled')
  await expect(disabled).toHaveClass(/is-disabled/)
  const disabledButtons = disabled.locator('.fit-ai-conversations__item-main')
  await expect(disabledButtons).toHaveCount(4)
  for (const button of await disabledButtons.all()) await expect(button).toBeDisabled()
  await expect(disabled.locator('[data-conversation-id="c2"]')).toHaveAttribute(
    'aria-current',
    'true',
  )
  await disabledButtons.nth(0).dispatchEvent('click')
  await expect(disabled.locator('[data-conversation-id="c2"]')).toHaveAttribute(
    'aria-current',
    'true',
  )
  await expectNoHorizontalOverflow(page)
})

test('Conversations 分组：置顶排序、折叠展开与 group-toggle 状态', async ({ page }) => {
  await page.goto('/demo/ai/conversations/groups?theme=light')
  const target = page.getByTestId('conversations-groups')
  await expect(target.locator('.fit-ai-conversations__header')).toHaveText('历史会话')
  const sections = target.locator('.fit-ai-conversations__group')
  await expect(sections).toHaveCount(3)
  await expect(sections.nth(0).locator('.fit-ai-conversations__title')).toHaveText([
    'Beta.3 组件契约梳理',
    'Vue Vapor 渲染排查',
  ])
  await expect(sections.nth(0).locator('.fit-ai-conversations__item-main').first()).toHaveClass(
    /is-pinned/,
  )
  await expect(sections.nth(0).locator('.fit-ai-conversations__pin')).toBeVisible()
  await expect(sections.nth(0).locator('.fit-ai-conversations__pinned-text')).toHaveText('已置顶')

  const yesterdayToggle = sections.nth(1).locator('.fit-ai-conversations__group-toggle')
  await expect(yesterdayToggle).toHaveAttribute('aria-expanded', 'true')
  await expect(sections.nth(1).locator('.fit-ai-conversations__item')).toHaveCount(1)
  await yesterdayToggle.click()
  await expect(yesterdayToggle).toHaveAttribute('aria-expanded', 'false')
  await expect(sections.nth(1).locator('.fit-ai-conversations__item')).toHaveCount(0)
  await expect(page.getByTestId('conversations-groups-toggle')).toHaveText('昨天:collapsed')
  await yesterdayToggle.click()
  await expect(yesterdayToggle).toHaveAttribute('aria-expanded', 'true')
  await expect(sections.nth(1).locator('.fit-ai-conversations__item')).toHaveCount(1)
  await expect(page.getByTestId('conversations-groups-toggle')).toHaveText('昨天:expanded')

  await target.locator('[data-conversation-id="g4"]').click()
  await expect(page.getByTestId('conversations-groups-state')).toHaveText('g4')
  await expect(target.locator('[data-conversation-id="g4"]')).toHaveAttribute(
    'aria-current',
    'true',
  )
  await expectNoHorizontalOverflow(page)
})

test('Conversations 重命名：Enter 提交、Esc/失焦取消、空标题不提交与底部新建', async ({ page }) => {
  await page.goto('/demo/ai/conversations/rename?theme=light')
  const target = page.getByTestId('conversations-rename')
  await target.getByRole('button', { name: '重命名 产品规划讨论' }).click()
  let input = target.locator('.fit-ai-conversations__rename-input')
  await expect(input).toBeVisible()
  await expect(input).toBeFocused()
  await expect(input).toHaveValue('产品规划讨论')
  await expect(input).toHaveAttribute('aria-label', '重命名 产品规划讨论')
  await input.fill('  新标题  ')
  await page.keyboard.press('Enter')
  await expect(input).toHaveCount(0)
  await expect(page.getByTestId('conversations-rename-state')).toHaveText('r1:新标题')
  await expect(target.locator('[data-conversation-id="r1"]')).toHaveText('新标题')
  await expect(target.locator('[data-conversation-id="r1"]')).toBeFocused()

  await target.getByRole('button', { name: '重命名 新标题' }).click()
  input = target.locator('.fit-ai-conversations__rename-input')
  await input.fill('不应提交')
  await page.keyboard.press('Escape')
  await expect(input).toHaveCount(0)
  await expect(target.locator('[data-conversation-id="r1"]')).toHaveText('新标题')
  await expect(page.getByTestId('conversations-rename-state')).toHaveText('r1:新标题')
  await expect(target.locator('[data-conversation-id="r1"]')).toBeFocused()

  await target.getByRole('button', { name: '重命名 新标题' }).click()
  input = target.locator('.fit-ai-conversations__rename-input')
  await input.fill('   ')
  await page.keyboard.press('Enter')
  await expect(input).toBeVisible()
  await expect(page.getByTestId('conversations-rename-state')).toHaveText('r1:新标题')

  await input.fill('失焦不提交')
  await page.getByTestId('conversations-rename-state').click()
  await expect(input).toHaveCount(0)
  await expect(target.locator('[data-conversation-id="r1"]')).toHaveText('新标题')
  await expect(page.getByTestId('conversations-rename-state')).toHaveText('r1:新标题')

  await page.getByTestId('conversations-rename-new').click()
  await expect(target.locator('[data-conversation-id="r3"]')).toHaveText('新会话 3')
  await expect(target.locator('[data-conversation-id="r3"]')).toHaveAttribute(
    'aria-current',
    'true',
  )
  await expect(page.getByTestId('conversations-rename-state')).toHaveText('new:r3')
  await expectNoHorizontalOverflow(page)
})

test('Welcome 基础：默认/覆盖文案、图标、居中布局与明暗语义色', async ({ page }) => {
  await page.goto('/demo/ai/welcome/basic?theme=light')
  const basic = page.getByTestId('welcome-basic')
  await expect(basic).toBeVisible()
  expect(await basic.evaluate((el) => el.tagName)).toBe('SECTION')
  await expect(basic).toHaveAttribute('aria-label', '有什么可以帮你？')
  await expect(basic.getByRole('heading', { level: 2 })).toHaveText('有什么可以帮你？')
  await expect(basic.locator('.fit-ai-welcome__description')).toHaveText(
    '开始新的对话，或从下方建议快速开始。',
  )
  await expect(basic.locator('.fit-ai-welcome__icon svg')).toHaveAttribute('aria-hidden', 'true')
  const custom = page.getByTestId('welcome-custom')
  await expect(custom).toHaveAttribute('aria-label', '开始新的对话')
  await expect(custom.getByRole('heading', { level: 2 })).toHaveText('开始新的对话')
  await expect(custom.locator('.fit-ai-welcome__description')).toHaveText(
    '输入问题或从推荐操作中选择，快速完成你的任务。',
  )
  const layout = await basic.evaluate((el) => {
    const style = getComputedStyle(el)
    return { display: style.display, alignItems: style.alignItems, textAlign: style.textAlign }
  })
  expect(layout).toEqual({ display: 'flex', alignItems: 'center', textAlign: 'center' })

  const lightIconColor = await basic
    .locator('.fit-ai-welcome__icon')
    .evaluate((el) => getComputedStyle(el).color)
  const lightTitleColor = await basic
    .locator('.fit-ai-welcome__title')
    .evaluate((el) => getComputedStyle(el).color)
  await page.goto('/demo/ai/welcome/basic?theme=dark')
  const dark = page.getByTestId('welcome-basic')
  await expect(dark).toBeVisible()
  const darkIconColor = await dark
    .locator('.fit-ai-welcome__icon')
    .evaluate((el) => getComputedStyle(el).color)
  const darkTitleColor = await dark
    .locator('.fit-ai-welcome__title')
    .evaluate((el) => getComputedStyle(el).color)
  expect(darkIconColor).not.toBe(lightIconColor)
  expect(darkTitleColor).not.toBe(lightTitleColor)
  expect(darkTitleColor).toBe('rgb(232, 239, 238)')
  await expectNoHorizontalOverflow(page)
})

test('Welcome 插槽：icon/title/description/default 与推荐入口交互', async ({ page }) => {
  await page.goto('/demo/ai/welcome/slots?theme=light')
  const target = page.getByTestId('welcome-slots')
  await expect(target).toBeVisible()
  await expect(target.locator('.fit-ai-welcome__icon svg')).toHaveCount(1)
  await expect(target.getByRole('heading', { level: 2 })).toHaveText('今天想聊些什么？')
  await expect(target.locator('.fit-ai-welcome__description')).toHaveText(
    '选择一个推荐操作，或直接输入你的问题开始对话。',
  )
  const suggestion = page.getByTestId('welcome-slots-suggestion')
  await expect(suggestion.locator('.fit-ai-suggestion__item')).toHaveCount(3)
  await suggestion.getByRole('button', { name: '总结一段长文 提炼关键结论与行动项' }).click()
  await expect(page.getByTestId('welcome-slots-state')).toHaveText('w1')
  const second = suggestion.getByRole('button', { name: '起草邮件回复 生成礼貌且简洁的回复' })
  await second.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('welcome-slots-state')).toHaveText('w2')
  await expectNoHorizontalOverflow(page)
})

test('Suggestion 基础：点击/键盘、禁用阻断、尺寸、换行布局与暗色语义色', async ({ page }) => {
  await page.goto('/demo/ai/suggestion/basic?theme=light')
  const target = page.getByTestId('suggestion-basic')
  await expect(target).toHaveAttribute('role', 'group')
  await expect(target).toHaveAttribute('aria-label', '推荐操作')
  await expect(target).toHaveClass(/fit-ai-suggestion--md/)
  const items = target.locator('.fit-ai-suggestion__item')
  await expect(items).toHaveCount(4)
  await expect(items.nth(0).locator('.fit-ai-suggestion__item-label')).toHaveText('总结要点')
  await expect(items.nth(1).locator('.fit-ai-suggestion__item-desc')).toHaveText('保留专业术语')
  const disabled = items.nth(2)
  await expect(disabled).toBeDisabled()
  await expect(disabled).toHaveClass(/is-disabled/)
  await disabled.dispatchEvent('click')
  await expect(page.getByTestId('suggestion-basic-state')).toHaveText('')
  await items.nth(0).click()
  await expect(page.getByTestId('suggestion-basic-state')).toHaveText('s1')
  const second = items.nth(1)
  await second.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('suggestion-basic-state')).toHaveText('s2')
  await expect(page.getByTestId('suggestion-sm')).toHaveClass(/fit-ai-suggestion--sm/)
  await expect(page.getByTestId('suggestion-sm')).toHaveAttribute('aria-label', '小尺寸推荐')
  await expect(page.getByTestId('suggestion-lg')).toHaveClass(/fit-ai-suggestion--lg/)
  const listStyle = await target.locator('.fit-ai-suggestion__list').evaluate((el) => {
    const style = getComputedStyle(el)
    return { display: style.display, flexWrap: style.flexWrap }
  })
  expect(listStyle).toEqual({ display: 'flex', flexWrap: 'wrap' })
  await expectNoHorizontalOverflow(page)

  await page.goto('/demo/ai/suggestion/basic?theme=dark')
  const dark = page.getByTestId('suggestion-basic')
  await expect(dark).toBeVisible()
  // Firefox 导航后保留指针位置：上一步点击的推荐项在暗色页同坐标仍处于 :hover，
  // 移开指针并等待背景过渡结束，再断言非悬停态的暗色语义令牌。
  await page.mouse.move(0, 0)
  const firstItem = dark.locator('.fit-ai-suggestion__item').first()
  await expect
    .poll(() => firstItem.evaluate((el) => getComputedStyle(el).backgroundColor))
    .toBe('rgb(25, 30, 33)')
  expect(await firstItem.evaluate((el) => getComputedStyle(el).color)).toBe('rgb(232, 239, 238)')
  await expectNoHorizontalOverflow(page)
})

test('Suggestion 自定义插槽与空态', async ({ page }) => {
  await page.goto('/demo/ai/suggestion/custom?theme=light')
  const target = page.getByTestId('suggestion-custom')
  await expect(target).toHaveAttribute('aria-label', '自定义推荐')
  const items = target.locator('.fit-ai-suggestion__item')
  await expect(items).toHaveCount(3)
  await expect(items.nth(0).locator('.suggestion-custom-example__index')).toHaveText('1')
  await expect(items.nth(0).locator('.suggestion-custom-example__label')).toHaveText('生成周报')
  await expect(items.nth(2).locator('.suggestion-custom-example__tag')).toHaveText('禁用')
  await expect(items.nth(2)).toBeDisabled()
  await items.nth(2).dispatchEvent('click')
  await expect(page.getByTestId('suggestion-custom-state')).toHaveText('')
  await items.nth(0).click()
  await expect(page.getByTestId('suggestion-custom-state')).toHaveText('c1')
  await items.nth(1).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('suggestion-custom-state')).toHaveText('c2')
  const empty = page.getByTestId('suggestion-empty')
  await expect(empty).toHaveAttribute('aria-label', '空推荐')
  await expect(empty.locator('.suggestion-custom-example__empty')).toHaveText('暂无推荐操作')
  await expect(empty.locator('.fit-ai-suggestion__list')).toHaveCount(0)
  await expectNoHorizontalOverflow(page)
})

test('明暗主题：会话列表暗色语义色生效且移动端不横向溢出', async ({ page }) => {
  await page.goto('/demo/ai/conversations/basic?theme=dark')
  const target = page.getByTestId('conversations-basic')
  await expect(target).toBeVisible()
  expect(await target.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(
    'rgb(25, 30, 33)',
  )
  expect(
    await target
      .locator('[data-conversation-id="c1"]')
      .evaluate((el) => getComputedStyle(el).color),
  ).toBe('rgb(45, 212, 191)')
  await expectNoHorizontalOverflow(page)
})
