import { expect, expectAccessible, test } from '../../../internal/testing/src/playwright/index'

// E04 国际化体系 e2e：打 playground 独立演示页（/demo/core/config-provider/locale 与
// /demo/ai/chat/locale），覆盖中英文文案、运行时切换、嵌套 Provider、未知语言回退、
// 显式 props 优先、表单校验响应式重算、长文案布局、axe 无障碍与移动端视口。

const CORE_URL = '/demo/core/config-provider/locale?theme=light'
const AI_URL = '/demo/ai/chat/locale?theme=light'

test.describe('E04 国际化体系', () => {
  test('核心组件：默认 zh-CN 文案与 ARIA 标签', async ({ page }) => {
    await page.goto(CORE_URL)
    const root = page.getByTestId('i18n-example')
    await expect(root).toBeVisible()

    const pg = page.getByTestId('pagination-block')
    await expect(pg.getByRole('navigation', { name: '分页' })).toBeVisible()
    await expect(pg.locator('.fit-pagination__total')).toHaveText('共 1234 条')
    await expect(pg.getByRole('button', { name: '上一页' })).toBeVisible()
    await expect(pg.getByRole('button', { name: '下一页' })).toBeVisible()
    await expect(pg.getByRole('button', { name: '第 2 页' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    await expect(pg.getByLabel('前往页码')).toHaveValue('2')
    await expect(pg.getByLabel('每页条数')).toBeVisible()
    await expect(pg.locator('.fit-pagination__jumper')).toContainText('前往')
    await expect(pg.locator('.fit-pagination__jumper')).toContainText('页')
    await expect(pg.locator('.fit-pagination__select option').first()).toHaveText('10 条/页')

    const tb = page.getByTestId('table-block')
    await expect(tb.locator('.fit-table__summary-row')).toContainText('合计')
    await expect(
      tb.getByRole('button', { name: '按Full legal name of the primary account holder排序' }),
    ).toBeVisible()
    await expect(tb.locator('.fit-table__sr-only')).toHaveText(['全选', '选择第 1 行'])
    await expect(page.getByTestId('table-empty-block')).toContainText('暂无数据')

    const sel = page.getByTestId('select-block')
    const combo = sel.getByRole('combobox')
    await expect(combo).toHaveValue('Option A')
    await sel.hover()
    await expect(sel.getByRole('button', { name: '清空' })).toBeVisible()
    await combo.click()
    await combo.fill('zzz')
    await expect(sel.locator('.fit-select__empty')).toHaveText('无匹配数据')
    await combo.press('Escape')

    const selEmpty = page.getByTestId('select-empty-block')
    await expect(selEmpty.locator('.fit-select__label')).toHaveText('请选择')
    await selEmpty.getByRole('combobox').click()
    await expect(selEmpty.locator('.fit-select__empty')).toHaveText('暂无数据')
    await selEmpty.getByRole('combobox').press('Escape')

    const form = page.getByTestId('form-block')
    await page.getByTestId('form-validate').click()
    await expect(form.locator('.fit-form-item__error')).toHaveText([
      '此字段为必填项',
      '不能小于 18',
    ])
    await expect(page.getByTestId('form-result')).toHaveText('false')

    const dlg = page.getByTestId('dialog-block')
    await expect(dlg.getByRole('dialog')).toBeVisible()
    await expect(dlg.getByRole('button', { name: '关闭' })).toBeVisible()
    await expect(
      dlg.getByRole('button', { name: 'Cancel and discard all unsaved changes' }),
    ).toBeVisible()
    await expect(dlg.getByRole('button', { name: 'Save and continue editing' })).toBeVisible()

    const drw = page.getByTestId('drawer-block')
    await expect(drw.getByRole('dialog')).toBeVisible()
    await expect(drw.locator('.fit-drawer__close')).toHaveAttribute('aria-label', '关闭')
    await expect(drw.locator('.fit-drawer__footer-close')).toHaveText('关闭')

    await expect(page.getByTestId('empty-block')).toContainText('暂无数据')
    await expect(page.getByTestId('loading-block').getByRole('status')).toHaveAttribute(
      'aria-label',
      '加载中',
    )

    const input = page.getByTestId('input-block')
    await input.hover()
    await expect(input.locator('.fit-input__clear')).toHaveAttribute('aria-label', '清空')
    await expect(input.locator('.fit-input__password')).toHaveAttribute('aria-label', '显示密码')
    await input.locator('.fit-input__password').click()
    await expect(input.locator('.fit-input__password')).toHaveAttribute('aria-label', '隐藏密码')

    const num = page.getByTestId('input-number-block')
    await expect(num.locator('.fit-input-number__decrease')).toHaveAttribute('aria-label', '减少')
    await expect(num.locator('.fit-input-number__increase')).toHaveAttribute('aria-label', '增加')

    const tabs = page.getByTestId('tabs-block')
    await expect(tabs.getByRole('tablist', { name: '标签页' })).toBeVisible()
    await expect(tabs.getByRole('button', { name: '新增标签页' })).toBeVisible()
    await expect(
      page.getByTestId('menu-block').getByRole('navigation', { name: '导航菜单' }),
    ).toBeVisible()
    await expect(
      page.getByTestId('progress-block').getByRole('progressbar', { name: '进度' }),
    ).toBeVisible()
    await expect(
      page.getByTestId('breadcrumb-block').getByRole('navigation', { name: '面包屑' }),
    ).toBeVisible()

    const code = page.getByTestId('code-block-block')
    await expect(code.locator('.fit-code-block__title')).toHaveText('代码示例')
    await expect(code.getByRole('button', { name: '复制代码' })).toBeVisible()
    await expect(code.getByRole('group', { name: '代码示例' })).toBeVisible()
    await expect(
      page.getByTestId('alert-block').getByRole('button', { name: '关闭提示' }),
    ).toBeVisible()
    await expect(
      page.getByTestId('tag-block').getByRole('button', { name: '关闭标签' }),
    ).toBeVisible()
  })

  test('核心组件：运行时切换 en-US 与显式 props 优先', async ({ page }) => {
    await page.goto(CORE_URL)
    await page.getByTestId('locale-toggle').click()
    await expect(page.locator('.i18n-example__title')).toHaveText('Locale: en-US')

    const pg = page.getByTestId('pagination-block')
    await expect(pg.getByRole('navigation', { name: 'Pagination' })).toBeVisible()
    await expect(pg.locator('.fit-pagination__total')).toHaveText('Total 1234 items')
    await expect(pg.getByRole('button', { name: 'Previous page' })).toBeVisible()
    await expect(pg.getByRole('button', { name: 'Next page' })).toBeVisible()
    await expect(pg.getByRole('button', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page')
    await expect(pg.getByLabel('Go to page')).toHaveValue('2')
    await expect(pg.getByLabel('Items per page')).toBeVisible()
    await expect(pg.locator('.fit-pagination__jumper')).toContainText('Go to')
    await expect(pg.locator('.fit-pagination__jumper')).toContainText('page')
    await expect(pg.locator('.fit-pagination__select option').first()).toHaveText('10 / page')

    const tb = page.getByTestId('table-block')
    await expect(tb.locator('.fit-table__summary-row')).toContainText('Total')
    await expect(
      tb.getByRole('button', { name: 'Sort by Full legal name of the primary account holder' }),
    ).toBeVisible()
    await expect(tb.locator('.fit-table__sr-only')).toHaveText(['Select all', 'Select row 1'])
    await expect(page.getByTestId('table-empty-block')).toContainText('No data')

    const sel = page.getByTestId('select-block')
    const combo = sel.getByRole('combobox')
    await expect(combo).toHaveValue('Option A')
    await sel.hover()
    await expect(sel.getByRole('button', { name: 'Clear' })).toBeVisible()
    await combo.click()
    await combo.fill('zzz')
    await expect(sel.locator('.fit-select__empty')).toHaveText('No matching data')
    await combo.press('Escape')

    const selEmpty = page.getByTestId('select-empty-block')
    await expect(selEmpty.locator('.fit-select__label')).toHaveText('Please select')
    await selEmpty.getByRole('combobox').click()
    await expect(selEmpty.locator('.fit-select__empty')).toHaveText('No data')
    await selEmpty.getByRole('combobox').press('Escape')

    const form = page.getByTestId('form-block')
    await page.getByTestId('form-validate').click()
    await expect(form.locator('.fit-form-item__error')).toHaveText([
      'This field is required',
      'Must be at least 18',
    ])

    const dlg = page.getByTestId('dialog-block')
    await expect(dlg.getByRole('button', { name: 'Close' })).toBeVisible()
    await expect(
      dlg.getByRole('button', { name: 'Cancel and discard all unsaved changes' }),
    ).toBeVisible()
    await expect(dlg.getByRole('button', { name: 'Save and continue editing' })).toBeVisible()

    const drw = page.getByTestId('drawer-block')
    await expect(drw.locator('.fit-drawer__close')).toHaveAttribute('aria-label', 'Close')
    await expect(drw.locator('.fit-drawer__footer-close')).toHaveText('Close')

    await expect(page.getByTestId('empty-block')).toContainText('No data')
    await expect(page.getByTestId('loading-block').getByRole('status')).toHaveAttribute(
      'aria-label',
      'Loading',
    )

    const input = page.getByTestId('input-block')
    await input.hover()
    await expect(input.locator('.fit-input__clear')).toHaveAttribute('aria-label', 'Clear')
    await expect(input.locator('.fit-input__password')).toHaveAttribute(
      'aria-label',
      'Show password',
    )
    await input.locator('.fit-input__password').click()
    await expect(input.locator('.fit-input__password')).toHaveAttribute(
      'aria-label',
      'Hide password',
    )

    const num = page.getByTestId('input-number-block')
    await expect(num.locator('.fit-input-number__decrease')).toHaveAttribute(
      'aria-label',
      'Decrease',
    )
    await expect(num.locator('.fit-input-number__increase')).toHaveAttribute(
      'aria-label',
      'Increase',
    )

    const tabs = page.getByTestId('tabs-block')
    await expect(tabs.getByRole('tablist', { name: 'Tabs' })).toBeVisible()
    await expect(tabs.getByRole('button', { name: 'Add tab' })).toBeVisible()
    await expect(
      page.getByTestId('menu-block').getByRole('navigation', { name: 'Navigation menu' }),
    ).toBeVisible()
    await expect(
      page.getByTestId('progress-block').getByRole('progressbar', { name: 'Progress' }),
    ).toBeVisible()
    await expect(
      page.getByTestId('breadcrumb-block').getByRole('navigation', { name: 'Breadcrumb' }),
    ).toBeVisible()

    const code = page.getByTestId('code-block-block')
    await expect(code.locator('.fit-code-block__title')).toHaveText('Code example')
    await expect(code.getByRole('button', { name: 'Copy code' })).toBeVisible()
    await expect(code.getByRole('group', { name: 'Code example' })).toBeVisible()
    await expect(
      page.getByTestId('alert-block').getByRole('button', { name: 'Close alert' }),
    ).toBeVisible()
    await expect(
      page.getByTestId('tag-block').getByRole('button', { name: 'Close tag' }),
    ).toBeVisible()
  })

  test('核心组件：嵌套 Provider 隔离与未知语言回退 zh-CN', async ({ page }) => {
    await page.goto(CORE_URL)
    const nested = page.getByTestId('nested-provider')
    const fallback = page.getByTestId('fallback-provider')

    await expect(nested.getByRole('navigation', { name: 'Pagination' })).toBeVisible()
    await expect(nested.locator('.fit-pagination__total')).toHaveText('Total 5 items')
    await expect(nested).toContainText('No data')
    await expect(fallback.getByRole('navigation', { name: '分页' })).toBeVisible()
    await expect(fallback.locator('.fit-pagination__total')).toHaveText('共 5 条')
    await expect(fallback).toContainText('暂无数据')

    await page.getByTestId('nested-toggle').click()
    await expect(nested.getByRole('navigation', { name: '分页' })).toBeVisible()
    await expect(nested.locator('.fit-pagination__total')).toHaveText('共 5 条')
    await expect(nested).toContainText('暂无数据')
    await expect(page.getByTestId('pagination-block').locator('.fit-pagination__total')).toHaveText(
      '共 1234 条',
    )

    await page.getByTestId('locale-toggle').click()
    await expect(page.getByTestId('pagination-block').locator('.fit-pagination__total')).toHaveText(
      'Total 1234 items',
    )
    await expect(nested.locator('.fit-pagination__total')).toHaveText('共 5 条')
    await expect(fallback.locator('.fit-pagination__total')).toHaveText('共 5 条')
    await expect(fallback).toContainText('暂无数据')

    await page.getByTestId('nested-toggle').click()
    await expect(nested.locator('.fit-pagination__total')).toHaveText('Total 5 items')
    await expect(nested).toContainText('No data')
  })

  test('核心组件：表单校验错误随语言切换响应式重算', async ({ page }) => {
    await page.goto(CORE_URL)
    const form = page.getByTestId('form-block')
    await page.getByTestId('form-validate').click()
    await expect(form.locator('.fit-form-item__error')).toHaveText([
      '此字段为必填项',
      '不能小于 18',
    ])
    await page.getByTestId('locale-toggle').click()
    await expect(form.locator('.fit-form-item__error')).toHaveText([
      'This field is required',
      'Must be at least 18',
    ])
    await page.getByTestId('locale-toggle').click()
    await expect(form.locator('.fit-form-item__error')).toHaveText([
      '此字段为必填项',
      '不能小于 18',
    ])
    await expect(page.getByTestId('form-result')).toHaveText('false')
  })

  test('长文案布局：分页 / 对话框 / 代码块 / AI 输入区不溢出且关键操作可见', async ({ page }) => {
    await page.goto(CORE_URL)
    await page.getByTestId('locale-toggle').click()
    await expect(page.locator('.i18n-example__title')).toHaveText('Locale: en-US')

    const pg = page.getByTestId('pagination-block')
    const pgLayout = await pg.evaluate((el) => {
      const nav = el.querySelector('.fit-pagination') as HTMLElement
      const blockRect = el.getBoundingClientRect()
      const navRect = nav.getBoundingClientRect()
      return {
        overflow: nav.scrollWidth - nav.clientWidth,
        inside: navRect.left >= blockRect.left - 1 && navRect.right <= blockRect.right + 1,
      }
    })
    expect(pgLayout.overflow).toBeLessThanOrEqual(1)
    expect(pgLayout.inside).toBe(true)

    const dlg = page.getByTestId('dialog-block')
    await expect(
      dlg.getByRole('button', { name: 'Cancel and discard all unsaved changes' }),
    ).toBeVisible()
    await expect(dlg.getByRole('button', { name: 'Save and continue editing' })).toBeVisible()
    const dlgLayout = await dlg.evaluate((el) => {
      const panel = el.querySelector('.fit-dialog__panel') as HTMLElement
      const footer = el.querySelector('.fit-dialog__footer') as HTMLElement
      const buttons = [...el.querySelectorAll('.fit-dialog__footer button')] as HTMLElement[]
      const blockRect = el.getBoundingClientRect()
      const panelRect = panel.getBoundingClientRect()
      return {
        panelOverflow: panel.scrollWidth - panel.clientWidth,
        footerOverflow: footer.scrollWidth - footer.clientWidth,
        panelInBlock:
          panelRect.top >= blockRect.top - 1 &&
          panelRect.bottom <= blockRect.bottom + 1 &&
          panelRect.left >= blockRect.left - 1 &&
          panelRect.right <= blockRect.right + 1,
        buttonsInside: buttons.every((b) => {
          const r = b.getBoundingClientRect()
          return (
            r.left >= panelRect.left - 1 &&
            r.right <= panelRect.right + 1 &&
            r.top >= blockRect.top - 1 &&
            r.bottom <= blockRect.bottom + 1
          )
        }),
        buttonsTextOverflow: buttons.every(
          (b) => b.scrollWidth <= b.clientWidth + 1 && b.scrollHeight <= b.clientHeight + 1,
        ),
      }
    })
    expect(dlgLayout.panelOverflow).toBeLessThanOrEqual(1)
    expect(dlgLayout.footerOverflow).toBeLessThanOrEqual(1)
    expect(dlgLayout.panelInBlock).toBe(true)
    expect(dlgLayout.buttonsInside).toBe(true)
    expect(dlgLayout.buttonsTextOverflow).toBe(true)

    const code = page.getByTestId('code-block-block')
    const codeLayout = await code.evaluate((el) => {
      const header = el.querySelector('.fit-code-block__header') as HTMLElement
      const copy = el.querySelector('.fit-code-block__copy') as HTMLElement
      const headerRect = header.getBoundingClientRect()
      const copyRect = copy.getBoundingClientRect()
      return {
        overflow: header.scrollWidth - header.clientWidth,
        copyInside: copyRect.left >= headerRect.left - 1 && copyRect.right <= headerRect.right + 1,
      }
    })
    expect(codeLayout.overflow).toBeLessThanOrEqual(1)
    expect(codeLayout.copyInside).toBe(true)

    const rootLayout = await page.getByTestId('i18n-example').evaluate((el) => ({
      overflow: el.scrollWidth - el.clientWidth,
    }))
    expect(rootLayout.overflow).toBeLessThanOrEqual(1)

    await page.goto(AI_URL)
    await page.getByTestId('ai-locale-toggle').click()
    await expect(page.locator('.ai-i18n-example__title')).toHaveText('AI Locale: en-US')
    const sender = page.getByTestId('ai-sender-block')
    await expect(sender.getByRole('button', { name: 'Stop generating' })).toBeVisible()
    const senderLayout = await sender.evaluate((el) => {
      const root = el.querySelector('.fit-ai-sender') as HTMLElement
      return { overflow: root.scrollWidth - root.clientWidth }
    })
    expect(senderLayout.overflow).toBeLessThanOrEqual(1)
    const chatLayout = await page.getByTestId('ai-chat-block').evaluate((el) => {
      const root = el.querySelector('.fit-ai-chat') as HTMLElement
      return { overflow: root.scrollWidth - root.clientWidth }
    })
    expect(chatLayout.overflow).toBeLessThanOrEqual(1)
  })

  test('核心组件：中英文页面 axe 无 serious/critical 违规', async ({ page }) => {
    await page.goto(CORE_URL)
    await expect(page.getByTestId('i18n-example')).toBeVisible()
    await expectAccessible(page)
    await page.getByTestId('locale-toggle').click()
    await expect(page.locator('.i18n-example__title')).toHaveText('Locale: en-US')
    await expectAccessible(page)
  })

  test('AI 组件：独立语言配置、运行时切换与嵌套 Provider', async ({ page }) => {
    await page.goto(AI_URL)
    const root = page.getByTestId('ai-i18n-example')
    await expect(root).toBeVisible()

    const chat = page.getByTestId('ai-chat-block')
    await expect(chat.getByRole('region', { name: 'AI 会话' })).toBeVisible()
    await expect(chat.getByRole('log', { name: '消息列表' })).toBeVisible()
    await expect(chat.getByRole('group', { name: '提示词' })).toBeVisible()
    await expect(chat.getByRole('button', { name: 'Summarize' })).toBeVisible()
    await expect(chat.getByLabel('消息输入')).toBeVisible()
    await expect(chat.getByRole('button', { name: '发送' })).toBeVisible()

    const bubbles = page.getByTestId('ai-bubbles-block')
    await expect(bubbles.getByRole('img', { name: '用户头像' })).toBeVisible()
    await expect(bubbles.getByRole('img', { name: '助手头像' })).toHaveCount(3)
    await expect(bubbles.locator('.fit-ai-bubble__name')).toHaveText(['我', '助手', '助手', '助手'])
    await expect(bubbles.locator('.fit-ai-bubble__status')).toHaveText([
      '',
      '',
      '正在生成…',
      '生成失败',
    ])

    const list = page.getByTestId('ai-bubble-list-block')
    await expect(list.getByRole('log', { name: '消息列表' })).toBeVisible()
    const md = page.getByTestId('ai-markdown-block')
    await expect(md.getByRole('group', { name: 'javascript 代码块' })).toBeVisible()
    await expect(
      page.getByTestId('ai-prompts-block').getByRole('group', { name: '提示词' }),
    ).toBeVisible()
    const sender = page.getByTestId('ai-sender-block')
    await expect(sender.getByLabel('消息输入')).toBeVisible()
    await expect(sender.getByRole('button', { name: '停止生成' })).toBeVisible()
    await expect(sender.locator('.fit-ai-sender__status')).toHaveText('正在生成回复')

    const nested = page.getByTestId('ai-nested-provider')
    await expect(nested.getByLabel('Message input')).toBeVisible()
    await expect(nested.getByRole('button', { name: 'Send' })).toBeVisible()
    await expect(nested.getByRole('group', { name: 'Prompts' })).toBeVisible()

    await page.getByTestId('ai-locale-toggle').click()
    await expect(page.locator('.ai-i18n-example__title')).toHaveText('AI Locale: en-US')
    await expect(chat.getByRole('region', { name: 'AI conversation' })).toBeVisible()
    await expect(chat.getByRole('log', { name: 'Message list' })).toBeVisible()
    await expect(chat.getByRole('group', { name: 'Prompts' })).toBeVisible()
    await expect(chat.getByLabel('Message input')).toBeVisible()
    await expect(chat.getByRole('button', { name: 'Send' })).toBeVisible()
    await expect(bubbles.getByRole('img', { name: 'User avatar' })).toBeVisible()
    await expect(bubbles.getByRole('img', { name: 'Assistant avatar' })).toHaveCount(3)
    await expect(bubbles.locator('.fit-ai-bubble__name')).toHaveText([
      'You',
      'Assistant',
      'Assistant',
      'Assistant',
    ])
    await expect(bubbles.locator('.fit-ai-bubble__status')).toHaveText([
      '',
      '',
      'Generating…',
      'Generation failed',
    ])
    await expect(md.getByRole('group', { name: 'javascript code block' })).toBeVisible()
    await expect(
      page.getByTestId('ai-prompts-block').getByRole('group', { name: 'Prompts' }),
    ).toBeVisible()
    await expect(sender.getByLabel('Message input')).toBeVisible()
    await expect(sender.getByRole('button', { name: 'Stop generating' })).toBeVisible()
    await expect(sender.locator('.fit-ai-sender__status')).toHaveText('Generating response')

    await page.getByTestId('ai-nested-toggle').click()
    await expect(nested.getByLabel('消息输入')).toBeVisible()
    await expect(nested.getByRole('button', { name: '发送' })).toBeVisible()
    await expect(nested.getByRole('group', { name: '提示词' })).toBeVisible()
    await expect(chat.getByRole('region', { name: 'AI conversation' })).toBeVisible()
  })

  test('AI 组件：中英文页面 axe 无 serious/critical 违规', async ({ page }) => {
    await page.goto(AI_URL)
    await expect(page.getByTestId('ai-i18n-example')).toBeVisible()
    await expectAccessible(page)
    await page.getByTestId('ai-locale-toggle').click()
    await expect(page.locator('.ai-i18n-example__title')).toHaveText('AI Locale: en-US')
    await expectAccessible(page)
  })
})
