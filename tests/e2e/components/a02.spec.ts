import { expect, test } from '../../../internal/testing/src/playwright/index'

// A02 AI 输入类组件 e2e：打 playground 独立演示页（/demo/ai/<组件>/<示例>）。
// 覆盖 Sender 受控输入/Enter 发送/Shift+Enter 换行/IME 保护/发送停止切换/
// 尺寸/禁用/错误 aria/autosize，与 Prompts 扁平/分组/disabled 守卫。

test('Sender：v-model 同步、trim 提交与空文本禁发', async ({ page }) => {
  await page.goto('/demo/ai/sender/basic?theme=light')
  const basic = page.getByTestId('sender-basic')
  const textarea = basic.locator('textarea')
  const send = basic.getByRole('button', { name: '发送' })
  // 空文本：发送按钮禁用
  await expect(send).toBeDisabled()
  await textarea.fill('  你好  ')
  await expect(send).toBeEnabled()
  await send.click()
  // submit 携带 trim 后文本，示例提交后清空输入
  await expect(page.getByTestId('sender-basic-state')).toHaveText('你好')
  await expect(textarea).toHaveValue('')
  // 纯空白同样禁发
  await textarea.fill('   ')
  await expect(send).toBeDisabled()
})

test('Sender：Enter 发送、Shift+Enter 换行', async ({ page }) => {
  await page.goto('/demo/ai/sender/basic?theme=light')
  const textarea = page.getByTestId('sender-basic').locator('textarea')
  await textarea.fill('第一行')
  await textarea.press('Shift+Enter')
  await textarea.pressSequentially('第二行')
  // Shift+Enter 不发送，插入换行
  await expect(page.getByTestId('sender-basic-state')).toHaveText('')
  await expect(textarea).toHaveValue('第一行\n第二行')
  await textarea.press('Enter')
  await expect(page.getByTestId('sender-basic-state')).toHaveText('第一行\n第二行')
  await expect(textarea).toHaveValue('')
})

test('Sender：中文输入法组合期间不更新 model、Enter 不发送', async ({ page }) => {
  await page.goto('/demo/ai/sender/basic?theme=light')
  const textarea = page.getByTestId('sender-basic').locator('textarea')
  await textarea.focus()
  await textarea.evaluate((el) => {
    el.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }))
    ;(el as HTMLTextAreaElement).value = '你'
    el.dispatchEvent(new InputEvent('input', { bubbles: true, data: '你', isComposing: true }))
    // 组合期间的 Enter（isComposing）不得触发发送
    el.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, isComposing: true }),
    )
  })
  await expect(page.getByTestId('sender-basic-state')).toHaveText('')
  await textarea.evaluate((el) => {
    el.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: '你' }))
  })
  // compositionend 一次性提交 model
  await expect(textarea).toHaveValue('你')
  await textarea.press('Enter')
  await expect(page.getByTestId('sender-basic-state')).toHaveText('你')
})

test('Sender：尺寸类、禁用与 maxlength', async ({ page }) => {
  await page.goto('/demo/ai/sender/basic?theme=light')
  await expect(page.getByTestId('sender-sm')).toHaveClass(/fit-ai-sender--sm/)
  await expect(page.getByTestId('sender-md')).toHaveClass(/fit-ai-sender--md/)
  await expect(page.getByTestId('sender-lg')).toHaveClass(/fit-ai-sender--lg/)
  const disabled = page.getByTestId('sender-disabled')
  await expect(disabled).toHaveClass(/is-disabled/)
  await expect(disabled.locator('textarea')).toBeDisabled()
  await expect(disabled.getByRole('button', { name: '发送' })).toBeDisabled()
})

test('Sender：错误态 aria 接线与 role=alert', async ({ page }) => {
  await page.goto('/demo/ai/sender/basic?theme=light')
  const target = page.getByTestId('sender-error')
  await expect(target).toHaveClass(/is-error/)
  const error = target.locator('.fit-ai-sender__error')
  await expect(error).toHaveAttribute('role', 'alert')
  await expect(error).toHaveText('内容超出限制，请精简后重试')
  const textarea = target.locator('textarea')
  await expect(textarea).toHaveAttribute('aria-invalid', 'true')
  const errorId = await error.getAttribute('id')
  await expect(textarea).toHaveAttribute('aria-describedby', errorId ?? '')
  // 隐藏 label for 关联
  const inputId = await textarea.getAttribute('id')
  await expect(target.locator('label')).toHaveAttribute('for', inputId ?? '')
})

test('Sender：autosize 高度自适应与固定行数', async ({ page }) => {
  await page.goto('/demo/ai/sender/basic?theme=light')
  await expect(page.getByTestId('sender-fixed').locator('textarea')).toHaveAttribute('rows', '2')
  const ranged = page.getByTestId('sender-autosize').locator('textarea')
  await expect(ranged).toHaveAttribute('rows', '2')
  const textarea = page.getByTestId('sender-basic').locator('textarea')
  const before = (await textarea.boundingBox())?.height ?? 0
  await textarea.fill('一\n二\n三\n四')
  await expect.poll(async () => (await textarea.boundingBox())?.height ?? 0).toBeGreaterThan(before)
  // 超出 maxRows（默认 6）：固定高度并出现纵向滚动
  await textarea.fill(Array.from({ length: 20 }, (_, i) => `第${i}行`).join('\n'))
  await expect
    .poll(async () => textarea.evaluate((el) => getComputedStyle(el).overflowY))
    .toBe('auto')
})

test('Sender 对话：发送 → 停止 → 再发送至完成', async ({ page }) => {
  await page.goto('/demo/ai/sender/conversation?theme=light')
  const target = page.getByTestId('sender-conversation')
  const textarea = target.locator('textarea')
  await textarea.fill('介绍一下你自己')
  await textarea.press('Enter')
  await expect(page.getByTestId('sender-conversation-status')).toHaveText('streaming')
  // loading：停止按钮 + role=status 播报
  const stop = target.getByRole('button', { name: '停止生成' })
  await expect(stop).toBeVisible()
  await expect(target.locator('.fit-ai-sender__status')).toHaveText('正在生成回复')
  await expect(page.getByTestId('sender-conversation-log')).toContainText('我：介绍一下你自己')
  await stop.click()
  await expect(page.getByTestId('sender-conversation-status')).toHaveText('cancelled')
  await expect(target.locator('.fit-ai-sender__status')).toHaveText('已停止生成')
  await expect(target.getByRole('button', { name: '发送' })).toBeVisible()
  // 再发送：状态清除并流式完成
  await textarea.fill('继续')
  await textarea.press('Enter')
  await expect(target.locator('.fit-ai-sender__status')).toHaveText('正在生成回复')
  await expect(page.getByTestId('sender-conversation-status')).toHaveText('completed', {
    timeout: 10_000,
  })
  await expect(page.getByTestId('sender-conversation-log')).toContainText('模拟助手')
})

test('Prompts：扁平选择、disabled 守卫与尺寸类', async ({ page }) => {
  await page.goto('/demo/ai/prompts/basic?theme=light')
  const basic = page.getByTestId('prompts-basic')
  await expect(basic).toHaveAttribute('role', 'group')
  await expect(basic).toHaveAttribute('aria-label', '快捷提示词')
  await basic.getByRole('button', { name: /总结要点/ }).click()
  await expect(page.getByTestId('prompts-basic-state')).toHaveText('请总结以下内容的要点：')
  // disabled 项：aria-disabled 且点击不触发 select
  const disabled = basic.getByRole('button', { name: /润色文案/ })
  await expect(disabled).toHaveAttribute('aria-disabled', 'true')
  await disabled.click({ force: true })
  await expect(page.getByTestId('prompts-basic-state')).toHaveText('请总结以下内容的要点：')
  // description 渲染
  await expect(basic.locator('.fit-ai-prompts__item-desc')).toHaveText('保留专业术语')
  await expect(page.getByTestId('prompts-sm')).toHaveClass(/fit-ai-prompts--sm/)
  await expect(page.getByTestId('prompts-lg')).toHaveClass(/fit-ai-prompts--lg/)
})

test('Prompts：分组标题 aria-labelledby 与分组选择', async ({ page }) => {
  await page.goto('/demo/ai/prompts/groups?theme=light')
  const target = page.getByTestId('prompts-groups')
  const titles = target.locator('.fit-ai-prompts__group-title')
  await expect(titles).toHaveText(['写作', '编程'])
  // 每组 ul 经 aria-labelledby 关联组标题 id
  const lists = target.locator('.fit-ai-prompts__list')
  await expect(lists).toHaveCount(2)
  for (let i = 0; i < 2; i++) {
    const titleId = await titles.nth(i).getAttribute('id')
    await expect(lists.nth(i)).toHaveAttribute('aria-labelledby', titleId ?? '')
  }
  await target.getByRole('button', { name: /代码评审/ }).click()
  await expect(page.getByTestId('prompts-groups-state')).toHaveText(
    '请评审以下代码并给出改进建议：',
  )
  // 键盘可达：Tab 聚焦后 Enter 触发
  await target.getByRole('button', { name: /生成大纲/ }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('prompts-groups-state')).toHaveText('请为以下主题生成大纲：')
})
