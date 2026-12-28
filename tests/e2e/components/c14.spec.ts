import { expect, test } from '../../../internal/testing/src/playwright/index'

// C14 FitSelect 增强 e2e：远程搜索（防抖/loading/错误/重试/IME/标签缓存）、
// readonly（含表单上下文）、虚拟滚动、自定义插槽、多选标签折叠
// （Chromium desktop-1440 + mobile-390）。

test('Select 远程搜索：防抖、loading、结果替换、标签缓存与 IME', async ({ page }) => {
  await page.goto('/demo/core/select/remote?theme=light')
  const select = page.getByTestId('select-remote')
  const input = select.getByRole('combobox')
  const state = page.getByTestId('select-remote-state')
  await expect(state).toHaveText('value=c1|query=|requests=0')
  await expect(input).toHaveValue('客户 1')
  // 展开：初始选项
  await input.click()
  await expect(page.getByRole('listbox')).toBeVisible()
  await expect(page.getByRole('option')).toHaveCount(5)
  // 防抖：连续输入只触发最后一次请求；loading 浮层可见
  await input.fill('张')
  await input.fill('李')
  await expect(page.locator('.fit-select__loading')).toBeVisible()
  await expect(page.locator('.fit-select__loading')).toContainText('加载中…')
  await expect(page.getByRole('option', { name: '李四' })).toBeVisible()
  await expect(page.getByRole('option')).toHaveCount(2)
  await expect(state).toHaveText('value=c1|query=李|requests=1')
  // 关闭后已选标签保留缓存文案（options 已被远程结果替换）
  await input.press('Escape')
  await expect(page.getByRole('listbox')).toBeHidden()
  await expect(input).toHaveValue('客户 1')
  // 再次搜索并验证 IME 组合期间不发出 search
  await input.click()
  await expect(page.getByRole('option')).toHaveCount(5)
  await input.dispatchEvent('compositionstart')
  await input.evaluate((el) => {
    ;(el as HTMLInputElement).value = '王'
  })
  await input.dispatchEvent('input')
  await expect(page.locator('.fit-select__loading')).toBeHidden()
  await expect(state).toHaveText('value=c1|query=|requests=1')
  await input.dispatchEvent('compositionend')
  await expect(page.locator('.fit-select__loading')).toBeVisible()
  await expect(page.getByRole('option', { name: '王五' })).toBeVisible()
  await expect(state).toHaveText('value=c1|query=王|requests=2')
  // 请求失败态：默认错误文案 + 重试按钮
  await input.fill('error')
  await expect(page.locator('.fit-select__error-text')).toHaveText('加载失败')
  await expect(page.locator('.fit-select__error-text')).toHaveAttribute('role', 'alert')
  const retry = page.locator('.fit-select__retry')
  await expect(retry).toHaveText('重试')
  await expect(page.getByRole('option')).toHaveCount(0)
  await retry.click()
  await expect(page.locator('.fit-select__loading')).toBeVisible()
  await expect(page.getByRole('option', { name: '张三' })).toBeVisible()
  await expect(page.locator('.fit-select__error')).toHaveCount(0)
  await expect(state).toHaveText('value=c1|query=error|requests=4')
})

test('Select 只读：不可打开、隐藏清空、继承表单只读上下文', async ({ page }) => {
  await page.goto('/demo/core/select/readonly?theme=light')
  const single = page.getByTestId('select-readonly-single')
  const singleCombobox = single.getByRole('combobox')
  await expect(single).toHaveClass(/is-readonly/)
  await expect(singleCombobox).toHaveAttribute('aria-readonly', 'true')
  await expect(singleCombobox).toHaveAttribute('tabindex', '0')
  await singleCombobox.click()
  await expect(page.getByRole('listbox')).toBeHidden()
  await singleCombobox.press('ArrowDown')
  await expect(page.getByRole('listbox')).toBeHidden()
  await single.hover()
  await expect(single.getByRole('button', { name: '清空' })).toHaveCount(0)
  // 只读多选：标签关闭按钮隐藏
  const multiple = page.getByTestId('select-readonly-multiple')
  await expect(multiple.locator('.fit-select__tag')).toHaveCount(2)
  await expect(multiple.locator('.fit-select__tag-close')).toHaveCount(0)
  // 表单只读上下文继承
  const formSelect = page.getByTestId('select-readonly-form-city')
  const formCombobox = formSelect.getByRole('combobox')
  await expect(formSelect).toHaveClass(/is-readonly/)
  await formCombobox.click()
  await expect(page.getByRole('listbox')).toBeHidden()
  await formSelect.hover()
  await expect(formSelect.getByRole('button', { name: '清空' })).toHaveCount(0)
  // 切换为可编辑：可打开、选择与清空
  await page.getByTestId('select-readonly-toggle').click()
  await expect(page.getByTestId('select-readonly-state')).toHaveText('可编辑模式')
  await expect(formSelect).not.toHaveClass(/is-readonly/)
  await formCombobox.click()
  await expect(page.getByRole('listbox')).toBeVisible()
  await page.getByRole('option', { name: '北京' }).click()
  await expect(formCombobox).toContainText('北京')
  await formSelect.hover()
  await formSelect.getByRole('button', { name: '清空' }).click()
  await expect(formCombobox).toContainText('请选择')
})

test('Select 虚拟滚动：仅渲染可视区、滚动与键盘跨全量选项、过滤', async ({ page }) => {
  await page.goto('/demo/core/select/virtual?theme=light')
  const select = page.getByTestId('select-virtual')
  const input = select.getByRole('combobox')
  await input.click()
  const listbox = page.getByRole('listbox')
  await expect(listbox).toBeVisible()
  await expect(page.getByRole('option')).toHaveCount(12)
  await expect(page.getByRole('option', { name: '选项 1', exact: true })).toBeVisible()
  // 滚动到底部：仅渲染末尾窗口
  await listbox.evaluate((el) => {
    el.scrollTop = el.scrollHeight
    el.dispatchEvent(new Event('scroll'))
  })
  await expect(page.getByRole('option', { name: '选项 10000', exact: true })).toBeVisible()
  await expect(page.getByRole('option')).toHaveCount(12)
  await expect(page.getByRole('option', { name: '选项 1', exact: true })).toHaveCount(0)
  // 键盘跨全量选项并滚动活动项可见
  await input.focus()
  await input.press('Home')
  const activeId = await input.getAttribute('aria-activedescendant')
  expect(activeId).toBeTruthy()
  await expect(page.locator(`#${activeId}`)).toHaveText('选项 1')
  await input.press('End')
  const endId = await input.getAttribute('aria-activedescendant')
  expect(endId).toBeTruthy()
  await expect(page.locator(`#${endId}`)).toHaveText('选项 10000')
  await input.press('ArrowUp')
  const prevId = await input.getAttribute('aria-activedescendant')
  expect(prevId).toBeTruthy()
  await expect(page.locator(`#${prevId}`)).toHaveText('选项 9999')
  await input.press('Enter')
  await expect(page.getByTestId('select-virtual-state')).toHaveText('single=9999')
  await expect(input).toHaveValue('选项 9999')
  // 过滤后仅渲染命中项
  await input.click()
  await input.fill('5000')
  await expect(page.getByRole('option')).toHaveCount(1)
  await expect(page.getByRole('option', { name: '选项 5000', exact: true })).toBeVisible()
  await page.getByRole('option', { name: '选项 5000', exact: true }).click()
  await expect(page.getByTestId('select-virtual-state')).toHaveText('single=5000')
  // 多选虚拟滚动
  const multiple = page.getByTestId('select-virtual-multiple')
  await multiple.getByRole('combobox').click()
  await expect(page.getByRole('option')).toHaveCount(12)
  await page.getByRole('option', { name: '选项 1', exact: true }).click()
  await expect(page.getByTestId('select-virtual-multiple-state')).toHaveText('multiple=1')
  await page.getByRole('option', { name: '选项 2', exact: true }).click()
  await expect(page.getByTestId('select-virtual-multiple-state')).toHaveText('multiple=1,2')
  await expect(multiple.locator('.fit-select__tag')).toHaveCount(2)
})

test('Select 自定义插槽：选项、已选项、空态与错误态', async ({ page }) => {
  await page.goto('/demo/core/select/custom?theme=light')
  const single = page.getByTestId('select-custom-single')
  await expect(single.locator('.select-custom-example__selected')).toContainText('专业版')
  await expect(single.locator('.select-custom-example__selected')).toContainText('pro')
  const singleCombobox = single.getByRole('combobox')
  await singleCombobox.click()
  const singleListbox = page.locator(`#${await singleCombobox.getAttribute('aria-controls')}`)
  await expect(singleListbox.locator('.select-custom-example__option')).toHaveCount(3)
  await expect(singleListbox.locator('.select-custom-example__option').first()).toContainText(
    '基础版',
  )
  await expect(singleListbox.locator('.select-custom-example__option').first()).toContainText(
    'starter',
  )
  await page.getByRole('option', { name: /企业版/ }).click()
  await expect(page.getByTestId('select-custom-single-state')).toHaveText('plan=enterprise')
  await expect(single.locator('.select-custom-example__selected')).toContainText('企业版')
  await expect(single.locator('.select-custom-example__selected')).toContainText('enterprise')
  // 多选自定义标签
  const multiple = page.getByTestId('select-custom-multiple')
  await expect(multiple.locator('.select-custom-example__tag')).toHaveText(['#前端'])
  await multiple.getByRole('combobox').click()
  await page.getByRole('option', { name: /后端/ }).click()
  await expect(page.getByTestId('select-custom-multiple-state')).toHaveText(
    'roles=frontend,backend',
  )
  await expect(multiple.locator('.select-custom-example__tag')).toHaveText(['#前端', '#后端'])
  await multiple.getByRole('combobox').press('Escape')
  // 空态插槽
  const empty = page.getByTestId('select-custom-empty')
  const emptyInput = empty.getByRole('combobox')
  await emptyInput.click()
  await emptyInput.fill('abc')
  await expect(page.locator('.select-custom-example__empty')).toHaveText('没有找到「abc」相关选项')
  await emptyInput.press('Escape')
  // 错误态插槽与自定义重试
  const error = page.getByTestId('select-custom-error')
  await error.getByRole('combobox').click()
  await expect(page.locator('.select-custom-example__error-text')).toHaveText('加载失败')
  await page.getByTestId('select-custom-retry').click()
  await expect(page.getByTestId('select-custom-retry-state')).toHaveText('retries=1')
})

test('Select 多选标签折叠：+M、隐藏项提示与移除更新', async ({ page }) => {
  await page.goto('/demo/core/select/tags?theme=light')
  const collapsed = page.getByTestId('select-tags-collapsed')
  await expect(collapsed.locator('.fit-select__tag')).toHaveCount(4)
  const more = collapsed.locator('.fit-select__tag--more')
  await expect(more).toContainText('+2')
  await expect(more).toHaveAttribute('title', '还有 2 项未显示：深圳、杭州')
  await expect(more).toContainText('还有 2 项未显示：深圳、杭州')
  await expect(page.getByTestId('select-tags-collapsed-state')).toHaveText(
    'collapsed=bj,sh,gz,sz,hz',
  )
  await collapsed.getByRole('button', { name: '移除 北京' }).click()
  await expect(page.getByTestId('select-tags-collapsed-state')).toHaveText('collapsed=sh,gz,sz,hz')
  await expect(collapsed.locator('.fit-select__tag')).toHaveCount(4)
  await expect(more).toContainText('+1')
  await expect(more).toHaveAttribute('title', '还有 1 项未显示：杭州')
  const all = page.getByTestId('select-tags-all')
  await expect(all.locator('.fit-select__tag')).toHaveCount(5)
  await expect(all.locator('.fit-select__tag--more')).toHaveCount(0)
})
