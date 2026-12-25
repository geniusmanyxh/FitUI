import { expect, test } from '../../../internal/testing/src/playwright/index'

// C11 Select/CodeBlock e2e：打 playground 独立演示页（/demo/core/<组件>/<示例>）。
// 覆盖场景 4（Select 搜索/选择/清空）、键盘 listbox、IME 组合保护、表单联动、
// CodeBlock 复制与异步高亮，以及画廊分片静态展示与暗色切换。

test('Select：单选展开/选择/禁用项与 aria 契约', async ({ page }) => {
  await page.goto('/demo/core/select/basic?theme=light')
  const basic = page.getByTestId('select-basic')
  const combobox = basic.getByRole('combobox')
  await expect(combobox).toHaveAttribute('aria-expanded', 'false')
  await expect(combobox).toHaveAttribute('aria-haspopup', 'listbox')
  // 展开：aria-controls 关联可见 listbox，选项 role/aria-selected 完整
  await combobox.click()
  await expect(combobox).toHaveAttribute('aria-expanded', 'true')
  const listbox = page.getByRole('listbox')
  await expect(listbox).toBeVisible()
  await expect(combobox).toHaveAttribute('aria-controls', (await listbox.getAttribute('id')) ?? '')
  await expect(page.getByRole('option')).toHaveCount(4)
  // 选择：v-model 状态联动、浮层关闭、回显 label
  await page.getByRole('option', { name: '北京' }).click()
  await expect(page.getByTestId('select-basic-state')).toHaveText('bj')
  await expect(listbox).toBeHidden()
  await expect(combobox).toContainText('北京')
  // 重开：选中项 aria-selected；禁用项 aria-disabled 且点击不生效
  await combobox.click()
  await expect(page.getByRole('option', { name: '北京' })).toHaveAttribute('aria-selected', 'true')
  const disabled = page.getByRole('option', { name: '深圳' })
  await expect(disabled).toHaveAttribute('aria-disabled', 'true')
  await disabled.click({ force: true })
  await expect(page.getByTestId('select-basic-state')).toHaveText('bj')
})

test('Select：键盘 listbox（Arrow/Enter/Esc/Home/End/Space/Tab）与焦点还原', async ({ page }) => {
  await page.goto('/demo/core/select/basic?theme=light')
  const combobox = page.getByTestId('select-basic').getByRole('combobox')
  await combobox.focus()
  // ArrowDown 打开并 active 首个可用项（aria-activedescendant 寻址）
  await combobox.press('ArrowDown')
  await expect(combobox).toHaveAttribute('aria-expanded', 'true')
  const firstId = await combobox.getAttribute('aria-activedescendant')
  expect(firstId).toBeTruthy()
  await expect(page.locator(`#${firstId}`)).toHaveText('北京')
  // ArrowDown 移动 active，Enter 选中并关闭
  await combobox.press('ArrowDown')
  await expect(page.locator(`#${await combobox.getAttribute('aria-activedescendant')}`)).toHaveText(
    '上海',
  )
  await combobox.press('Enter')
  await expect(page.getByTestId('select-basic-state')).toHaveText('sh')
  await expect(combobox).toHaveAttribute('aria-expanded', 'false')
  // Enter 重开（active 落在选中项），Home/End 首尾（跳过禁用项），ArrowDown 循环
  await combobox.press('Enter')
  await expect(page.locator(`#${await combobox.getAttribute('aria-activedescendant')}`)).toHaveText(
    '上海',
  )
  await combobox.press('Home')
  await expect(page.locator(`#${await combobox.getAttribute('aria-activedescendant')}`)).toHaveText(
    '北京',
  )
  await combobox.press('End')
  await expect(page.locator(`#${await combobox.getAttribute('aria-activedescendant')}`)).toHaveText(
    '广州',
  )
  await combobox.press('ArrowDown')
  await expect(page.locator(`#${await combobox.getAttribute('aria-activedescendant')}`)).toHaveText(
    '北京',
  )
  // Esc 关闭且焦点还原到组合框
  await combobox.press('Escape')
  await expect(combobox).toHaveAttribute('aria-expanded', 'false')
  await expect(combobox).toBeFocused()
  // Space 开合（非 filterable）
  await combobox.press(' ')
  await expect(combobox).toHaveAttribute('aria-expanded', 'true')
  await combobox.press(' ')
  await expect(combobox).toHaveAttribute('aria-expanded', 'false')
  // Tab 关闭浮层并放行焦点
  await combobox.press('ArrowDown')
  await combobox.press('Tab')
  await expect(combobox).toHaveAttribute('aria-expanded', 'false')
  await expect(combobox).not.toBeFocused()
})

test('Select：外部点击关闭、清空按钮与禁用/尺寸/错误状态', async ({ page }) => {
  await page.goto('/demo/core/select/basic?theme=light')
  const basic = page.getByTestId('select-basic').getByRole('combobox')
  // 外部点击关闭
  await basic.click()
  await expect(page.getByRole('listbox')).toBeVisible()
  await page.locator('body').click({ position: { x: 5, y: 5 } })
  await expect(page.getByRole('listbox')).toBeHidden()
  // 清空：有值且悬停时显示，点击后回占位
  const clearable = page.getByTestId('select-clearable')
  await expect(clearable.getByRole('button', { name: '清空' })).toBeHidden()
  await clearable.hover()
  await clearable.getByRole('button', { name: '清空' }).click()
  await expect(clearable.getByRole('combobox')).toContainText('请选择')
  // 禁用：aria-disabled + tabindex=-1，点击不展开
  const disabled = page.getByTestId('select-disabled')
  await expect(disabled.getByRole('combobox')).toHaveAttribute('aria-disabled', 'true')
  await expect(disabled.getByRole('combobox')).toHaveAttribute('tabindex', '-1')
  await disabled.click({ force: true })
  await expect(page.getByRole('listbox')).toBeHidden()
  // 尺寸三档与错误状态
  await expect(page.getByTestId('select-sm')).toHaveClass(/fit-select--sm/)
  await expect(page.getByTestId('select-md')).toHaveClass(/fit-select--md/)
  await expect(page.getByTestId('select-lg')).toHaveClass(/fit-select--lg/)
  const error = page.getByTestId('select-error')
  await expect(error).toHaveClass(/is-error/)
  await expect(error.getByRole('combobox')).toHaveAttribute('aria-invalid', 'true')
})

test('Select：多选标签切换、remove-tag 与 multipleLimit 上限', async ({ page }) => {
  await page.goto('/demo/core/select/multiple?theme=light')
  const multiple = page.getByTestId('select-multiple')
  await expect(page.getByTestId('select-multiple-state')).toHaveText('bj')
  await expect(multiple.locator('.fit-select__tag')).toHaveCount(1)
  // 多选：点击选项切换选中，浮层保持打开
  await multiple.getByRole('combobox').click()
  await expect(page.getByRole('listbox')).toHaveAttribute('aria-multiselectable', 'true')
  await page.getByRole('option', { name: '上海' }).click()
  await expect(page.getByTestId('select-multiple-state')).toHaveText('bj,sh')
  await expect(page.getByRole('listbox')).toBeVisible()
  await page.getByRole('option', { name: '北京' }).click()
  await expect(page.getByTestId('select-multiple-state')).toHaveText('sh')
  // 标签关闭按钮移除已选值
  await multiple.getByRole('button', { name: '移除 上海' }).click()
  await expect(page.getByTestId('select-multiple-state')).toHaveText('')
  // 关闭多选浮层（teleport 浮层会遮挡下方控件）
  await multiple.getByRole('combobox').press('Escape')
  await expect(page.getByRole('listbox')).toBeHidden()
  // 上限 2：达到后未选项禁用、已选项仍可取消，超限点击不生效
  const limit = page.getByTestId('select-limit')
  await limit.getByRole('combobox').click()
  await page.getByRole('option', { name: '北京' }).click()
  await page.getByRole('option', { name: '上海' }).click()
  await expect(limit.locator('.fit-select__tag')).toHaveCount(2)
  await expect(page.getByRole('option', { name: '广州' })).toHaveAttribute('aria-disabled', 'true')
  await expect(page.getByRole('option', { name: '北京' })).not.toHaveAttribute(
    'aria-disabled',
    'true',
  )
  await page.getByRole('option', { name: '广州' }).click({ force: true })
  await expect(limit.locator('.fit-select__tag')).toHaveCount(2)
})

test('Select：filterable 搜索过滤与 IME 组合保护（场景 4）', async ({ page }) => {
  await page.goto('/demo/core/select/filterable?theme=light')
  const input = page.getByTestId('select-filterable').getByRole('combobox')
  await input.click()
  await expect(page.getByRole('option')).toHaveCount(5)
  // 直接输入过滤（忽略大小写按 label 包含）
  await input.fill('上')
  await expect(page.getByRole('option')).toHaveCount(1)
  await expect(page.getByRole('option', { name: '上海' })).toBeVisible()
  // 无匹配提示
  await input.fill('zzz')
  await expect(page.getByRole('option')).toHaveCount(0)
  await expect(page.locator('.fit-select__empty')).toHaveText('无匹配数据')
  await input.fill('')
  await expect(page.getByRole('option')).toHaveCount(5)
  // IME：compositionstart 后输入不过滤，compositionend 一次性提交
  await input.dispatchEvent('compositionstart')
  await input.evaluate((el) => {
    ;(el as HTMLInputElement).value = '杭'
  })
  await input.dispatchEvent('input')
  await expect(page.getByRole('option')).toHaveCount(5)
  await input.dispatchEvent('compositionend')
  await expect(page.getByRole('option')).toHaveCount(1)
  await expect(page.getByRole('option', { name: '杭州' })).toBeVisible()
  // Enter 选中过滤结果
  await input.press('Enter')
  await expect(page.getByTestId('select-filterable-state')).toHaveText('hz')
  await expect(input).toHaveValue('杭州')
})

test('Select：IME 组合期 Enter 不误选、Esc 不误关浮层（MAJOR-1 回归）', async ({ page }) => {
  await page.goto('/demo/core/select/filterable?theme=light')
  const input = page.getByTestId('select-filterable').getByRole('combobox')
  await input.click()
  await expect(page.getByRole('option')).toHaveCount(5)
  // 进入组合期：compositionstart 后输入不过滤
  await input.dispatchEvent('compositionstart')
  await input.evaluate((el) => {
    ;(el as HTMLInputElement).value = '杭'
  })
  await input.dispatchEvent('input')
  await expect(page.getByRole('option')).toHaveCount(5)
  // 组合确认回车（isComposing:true + keyCode 229）：不选中、不关闭、不 preventDefault
  const enterPrevented = await input.evaluate((el) => {
    const event = new KeyboardEvent('keydown', {
      key: 'Enter',
      keyCode: 229,
      isComposing: true,
      bubbles: true,
      cancelable: true,
    })
    el.dispatchEvent(event)
    return event.defaultPrevented
  })
  expect(enterPrevented).toBe(false)
  await expect(page.getByTestId('select-filterable-state')).toHaveText('')
  await expect(input).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByRole('option')).toHaveCount(5)
  // 组合期 Esc（IME 取消候选，经文档级 Esc 栈）：浮层保持打开
  await input.evaluate((el) => {
    el.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Escape',
        isComposing: true,
        bubbles: true,
        cancelable: true,
      }),
    )
  })
  await expect(input).toHaveAttribute('aria-expanded', 'true')
  // 组合结束一次性提交过滤，Enter 恢复正常选中
  await input.dispatchEvent('compositionend')
  await expect(page.getByRole('option')).toHaveCount(1)
  await input.press('Enter')
  await expect(page.getByTestId('select-filterable-state')).toHaveText('hz')
  await expect(input).toHaveValue('杭州')
})

test('Select：分组渲染与分组内过滤', async ({ page }) => {
  await page.goto('/demo/core/select/filterable?theme=light')
  const group = page.getByTestId('select-group')
  const input = group.getByRole('combobox')
  await input.click()
  await expect(page.getByRole('group')).toHaveCount(2)
  await expect(page.locator('.fit-select__group-title')).toHaveText(['华北', '华东'])
  await expect(page.getByRole('option')).toHaveCount(4)
  // 过滤保留含命中子项的分组
  await input.fill('杭')
  await expect(page.getByRole('group')).toHaveCount(1)
  await expect(page.locator('.fit-select__group-title')).toHaveText(['华东'])
  await page.getByRole('option', { name: '杭州' }).click()
  await expect(input).toHaveValue('杭州')
})

test('Select：表单联动（change 校验/错误传导/hidden input）', async ({ page }) => {
  await page.goto('/demo/core/select/form?theme=light')
  const combobox = page.getByTestId('select-form-city').getByRole('combobox')
  const hidden = page.locator('input[name="city"]')
  await expect(hidden).toHaveValue('')
  // 选择：hidden input 同步，无错误
  await combobox.click()
  await page.getByRole('option', { name: '北京' }).click()
  await expect(hidden).toHaveValue('bj')
  await expect(page.locator('.fit-form-item__error')).toHaveCount(0)
  // 清空触发 change 校验：required 错误 + aria-invalid + aria-describedby 关联错误 id
  await page.getByTestId('select-form-city').hover()
  await page.getByRole('button', { name: '清空' }).click()
  const error = page.locator('.fit-form-item__error')
  await expect(error).toHaveText('请选择城市')
  await expect(combobox).toHaveAttribute('aria-invalid', 'true')
  await expect(combobox).toHaveAttribute('aria-describedby', (await error.getAttribute('id')) ?? '')
  await expect(hidden).toHaveValue('')
  // 重新选择：错误消除
  await combobox.click()
  await page.getByRole('option', { name: '上海' }).click()
  await expect(page.locator('.fit-form-item__error')).toHaveCount(0)
  await expect(combobox).not.toHaveAttribute('aria-invalid', 'true')
  await expect(hidden).toHaveValue('sh')
})

test('CodeBlock：复制反馈与剪贴板内容、行号渲染', async ({ page, context, browserName }) => {
  if (browserName === 'chromium') {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  }
  await page.goto('/demo/core/code-block/basic?theme=light')
  const basic = page.getByTestId('code-basic')
  await expect(basic.locator('.fit-code-block__title')).toHaveText('基础用法')
  await expect(basic.locator('.fit-code-block__lang')).toHaveText('js')
  await expect(basic.getByRole('group', { name: '基础用法' })).toBeVisible()
  // 复制：role=status 反馈「已复制」，2 秒后复位
  await basic.getByRole('button', { name: '复制代码' }).click()
  await expect(basic.getByRole('status')).toHaveText('已复制')
  if (browserName === 'chromium') {
    const clipboard = await page.evaluate(() => navigator.clipboard.readText())
    expect(clipboard).toContain('function fib(n)')
    expect(clipboard).toContain('console.log(fib(10)) // 55')
  }
  await expect(basic.getByRole('status')).toHaveText('', { timeout: 4000 })
  // 行号：逐行编号且 aria-hidden，不进入复制文本
  const lines = page.getByTestId('code-lines')
  await expect(lines.locator('.fit-code-block__line-number')).toHaveCount(6)
  await expect(lines.locator('.fit-code-block__line-number').first()).toHaveText('1')
  await expect(lines.locator('.fit-code-block__line-number').first()).toHaveAttribute(
    'aria-hidden',
    'true',
  )
})

test('CodeBlock：多语言异步高亮 token 与 plaintext 纯文本降级', async ({ page }) => {
  await page.goto('/demo/core/code-block/languages?theme=light')
  // ts：keyword/property token
  const ts = page.getByTestId('code-ts')
  await expect(ts.locator('.fit-code-block__token--keyword').first()).toBeVisible()
  await expect(ts.locator('.fit-code-block__token--keyword').first()).toHaveText('interface')
  // html：tag/attr/comment token
  const html = page.getByTestId('code-html')
  await expect(html.locator('.fit-code-block__token--tag').first()).toBeVisible()
  await expect(html.locator('.fit-code-block__token--attr').first()).toBeVisible()
  await expect(html.locator('.fit-code-block__token--comment').first()).toContainText('模板片段')
  // css：property/number token
  const css = page.getByTestId('code-css')
  await expect(css.locator('.fit-code-block__token--property').first()).toBeVisible()
  await expect(css.locator('.fit-code-block__token--number').first()).toBeVisible()
  // plaintext：恒纯文本，无高亮 token
  const plain = page.getByTestId('code-plain')
  await expect(plain.locator('.fit-code-block__token--plain').first()).toHaveText('纯文本不高亮')
  await expect(plain.locator('.fit-code-block__token--keyword')).toHaveCount(0)
  // 高亮不改变原文：pre 文本与 code prop 一致
  await expect(ts.locator('pre')).toContainText('const user: User = { name:')
})

// 画廊侧：baseURL 覆盖为 component-gallery 宿主。
test.describe('画廊 C11 分片', () => {
  test.use({ baseURL: 'http://localhost:' + (process.env.FIT_GALLERY_TEST_PORT ?? 5310) })

  test('画廊静态展示与暗色切换', async ({ page }) => {
    await page.goto('/?theme=light')
    const section = page.getByTestId('gallery-c11')
    await expect(section).toBeVisible()
    // Select：尺寸三档 + 多选标签 + 分组/过滤触发器
    await expect(page.getByTestId('gallery-select-sm')).toHaveClass(/fit-select--sm/)
    await expect(page.getByTestId('gallery-select-md')).toHaveClass(/fit-select--md/)
    await expect(page.getByTestId('gallery-select-lg')).toHaveClass(/fit-select--lg/)
    await expect(
      page.getByTestId('gallery-select-multiple').locator('.fit-select__tag'),
    ).toHaveCount(2)
    await expect(page.getByTestId('gallery-select-placeholder')).toContainText('请选择城市')
    // CodeBlock：多语言高亮就绪
    await expect(
      page.getByTestId('gallery-code-js').locator('.fit-code-block__token--keyword').first(),
    ).toBeVisible()
    await expect(page.getByTestId('gallery-code-plain')).toContainText('纯文本不高亮')
    // 画廊内交互：展开单选浮层并选择
    await page.getByTestId('gallery-select-md').getByRole('combobox').click()
    await page.getByRole('option', { name: '广州' }).click()
    await expect(page.getByTestId('gallery-select-md')).toContainText('广州')
    // 暗色切换：主题属性驱动明暗语义
    await page.getByTestId('gallery-theme-toggle').click()
    await expect(page.locator('.fit-gallery')).toHaveAttribute('data-fit-theme', 'dark')
    await expect(section).toBeVisible()
  })
})
