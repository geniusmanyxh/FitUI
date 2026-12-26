import { expect, test } from '../../../internal/testing/src/playwright/index'

// C04 表单基础组件 e2e：打 playground 独立演示页（/demo/core/<组件>/<示例>）。
// 覆盖勾选/互斥/切换、Space/Enter/方向键、表单校验失败与成功、重置、
// 中文输入法组合输入（composition 期间不误触发校验）与防过期异步结果。

test('Checkbox：点击/Space/Enter 切换与 v-model 同步', async ({ page }) => {
  await page.goto('/demo/core/checkbox/basic?theme=light')
  const basic = page.getByTestId('cb-basic')
  const input = basic.locator('input')
  await expect(input).not.toBeChecked()
  await basic.click()
  await expect(input).toBeChecked()
  await expect(page.getByTestId('cb-basic-state')).toHaveText('已勾选')
  // 同一 v-model 的边框样式复选框同步选中
  await expect(page.getByTestId('cb-border').locator('input')).toBeChecked()
  // Space 走原生 input 语义
  await input.focus()
  await page.keyboard.press('Space')
  await expect(input).not.toBeChecked()
  await expect(page.getByTestId('cb-basic-state')).toHaveText('未勾选')
  // Enter 由 label keydown 补齐
  await page.keyboard.press('Enter')
  await expect(input).toBeChecked()
})

test('Checkbox：disabled/readonly 阻断与自定义值', async ({ page }) => {
  await page.goto('/demo/core/checkbox/basic?theme=light')
  await expect(page.getByTestId('cb-disabled').locator('input')).toBeDisabled()
  const readonly = page.getByTestId('cb-readonly')
  await expect(readonly.locator('input')).toHaveAttribute('aria-readonly', 'true')
  await readonly.click()
  await expect(readonly.locator('input')).not.toBeChecked()
  const custom = page.getByTestId('cb-custom')
  await expect(page.getByTestId('cb-custom-state')).toHaveText('no')
  await custom.click()
  await expect(page.getByTestId('cb-custom-state')).toHaveText('yes')
  await custom.click()
  await expect(page.getByTestId('cb-custom-state')).toHaveText('no')
})

test('CheckboxGroup：数组 model 与 min/max 截断', async ({ page }) => {
  await page.goto('/demo/core/checkbox/group?theme=light')
  await expect(page.getByTestId('cb-group-state')).toHaveText('beijing')
  await page.getByTestId('cb-city-shanghai').click()
  await expect(page.getByTestId('cb-group-state')).toHaveText('beijing,shanghai')
  await page.getByTestId('cb-city-beijing').click()
  await expect(page.getByTestId('cb-group-state')).toHaveText('shanghai')
  // min=1 max=2：达上限新增不生效，达下限取消不生效
  await expect(page.getByTestId('cb-limited-state')).toHaveText('a')
  await page.getByTestId('cb-limited-b').click()
  await expect(page.getByTestId('cb-limited-state')).toHaveText('a,b')
  await page.getByTestId('cb-limited-c').click()
  await expect(page.getByTestId('cb-limited-state')).toHaveText('a,b')
  await page.getByTestId('cb-limited-a').click()
  await expect(page.getByTestId('cb-limited-state')).toHaveText('b')
  await page.getByTestId('cb-limited-b').click()
  await expect(page.getByTestId('cb-limited-state')).toHaveText('b')
  // 整组禁用经上下文传导到原生 input
  for (const input of await page.getByTestId('cb-group-disabled').locator('input').all()) {
    await expect(input).toBeDisabled()
  }
})

test('Checkbox 全选：半选 aria-checked=mixed 与三态联动', async ({ page }) => {
  await page.goto('/demo/core/checkbox/indeterminate?theme=light')
  const checkAll = page.getByTestId('cb-check-all')
  const checkAllInput = checkAll.locator('input')
  const group = page.getByTestId('cb-city-group')
  await expect(page.getByTestId('cb-indeterminate-state')).toHaveText('空')
  await group.locator('.fit-checkbox').filter({ hasText: '北京' }).click()
  await expect(checkAllInput).toHaveAttribute('aria-checked', 'mixed')
  await expect(checkAll).toHaveClass(/is-indeterminate/)
  await checkAll.click()
  await expect(page.getByTestId('cb-indeterminate-state')).toHaveText('北京,上海,广州')
  await expect(checkAllInput).toBeChecked()
  await expect(checkAllInput).not.toHaveAttribute('aria-checked', 'mixed')
  await checkAll.click()
  await expect(page.getByTestId('cb-indeterminate-state')).toHaveText('空')
})

test('Radio：点击互斥与同名组方向键切换', async ({ page }) => {
  await page.goto('/demo/core/radio/basic?theme=light')
  await expect(page.getByTestId('radio-basic-state')).toHaveText('free')
  await page.getByTestId('radio-pro').click()
  await expect(page.getByTestId('radio-basic-state')).toHaveText('pro')
  await expect(page.getByTestId('radio-free').locator('input')).not.toBeChecked()
  // 原生同名组：方向键在 free/pro 间切换
  await page.getByTestId('radio-free').locator('input').focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByTestId('radio-basic-state')).toHaveText('pro')
  await page.keyboard.press('ArrowLeft')
  await expect(page.getByTestId('radio-basic-state')).toHaveText('free')
  // readonly 阻断选择但保持可聚焦（只读经 aria-disabled 传达，不设原生 disabled）。
  // Playwright 视 aria-disabled 控件的 label 为 disabled，force 保留真实指针点击语义
  const readonly = page.getByTestId('radio-readonly')
  await readonly.click({ force: true })
  await expect(page.getByTestId('radio-basic-state')).toHaveText('free')
  await expect(readonly).toHaveClass(/is-readonly/)
  await expect(readonly.locator('input')).toHaveAttribute('aria-disabled', 'true')
  await readonly.locator('input').focus()
  await expect(readonly.locator('input')).toBeFocused()
})

test('RadioGroup：互斥、方向键与禁用项', async ({ page }) => {
  await page.goto('/demo/core/radio/group?theme=light')
  await expect(page.getByTestId('radio-group-state')).toHaveText('md')
  await expect(page.getByTestId('radio-group')).toHaveAttribute('role', 'radiogroup')
  await page.getByTestId('radio-size-sm').click()
  await expect(page.getByTestId('radio-group-state')).toHaveText('sm')
  await expect(page.getByTestId('radio-size-md').locator('input')).not.toBeChecked()
  await expect(page.getByTestId('radio-size-xl').locator('input')).toBeDisabled()
  // 组内自动同名：方向键切换互斥
  await page.getByTestId('radio-size-sm').locator('input').focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByTestId('radio-group-state')).toHaveText('md')
  await page.keyboard.press('ArrowDown')
  await expect(page.getByTestId('radio-group-state')).toHaveText('lg')
  for (const input of await page.getByTestId('radio-group-disabled').locator('input').all()) {
    await expect(input).toBeDisabled()
  }
})

test('Switch：点击/Space/Enter 切换与 role=switch', async ({ page }) => {
  await page.goto('/demo/core/switch/basic?theme=light')
  const sw = page.getByTestId('sw-basic')
  await expect(sw).toHaveAttribute('role', 'switch')
  await expect(sw).toHaveAttribute('aria-checked', 'false')
  await sw.click()
  await expect(sw).toHaveAttribute('aria-checked', 'true')
  await expect(page.getByTestId('sw-basic-state')).toHaveText('开')
  await expect(page.getByTestId('sw-text')).toHaveText('开')
  await sw.focus()
  await page.keyboard.press('Space')
  await expect(sw).toHaveAttribute('aria-checked', 'false')
  await page.keyboard.press('Enter')
  await expect(sw).toHaveAttribute('aria-checked', 'true')
  // 自定义承载值
  await expect(page.getByTestId('sw-custom-state')).toHaveText('off')
  await page.getByTestId('sw-custom').click()
  await expect(page.getByTestId('sw-custom-state')).toHaveText('on')
})

test('Switch：disabled/loading 阻断切换', async ({ page }) => {
  await page.goto('/demo/core/switch/basic?theme=light')
  await expect(page.getByTestId('sw-disabled')).toBeDisabled()
  const loading = page.getByTestId('sw-loading')
  await expect(loading).toHaveAttribute('aria-busy', 'true')
  await expect(loading).toHaveAttribute('aria-disabled', 'true')
  await loading.dispatchEvent('click')
  await expect(loading).toHaveAttribute('aria-checked', 'false')
})

test('Switch：loading 切换与 beforeChange 确认/取消', async ({ page }) => {
  await page.goto('/demo/core/switch/features?theme=light')
  const target = page.getByTestId('sw-feat-loading')
  await page.getByTestId('sw-feat-loading-toggle').click()
  await expect(target).toHaveAttribute('aria-busy', 'true')
  await target.dispatchEvent('click')
  await expect(page.getByTestId('sw-feat-state')).toHaveText('关')
  await page.getByTestId('sw-feat-loading-toggle').click()
  await expect(target).not.toHaveAttribute('aria-busy', 'true')
  // beforeChange 确认：pending 期间阻断，200ms 后提交
  const before = page.getByTestId('sw-feat-before')
  await before.click()
  await expect(before).toHaveAttribute('aria-busy', 'true')
  await expect(page.getByTestId('sw-feat-message')).toHaveText('确认中…')
  await expect(page.getByTestId('sw-feat-state')).toHaveText('开')
  await expect(before).toHaveAttribute('aria-checked', 'true')
  await expect(before).not.toHaveAttribute('aria-busy', 'true')
  await expect(page.getByTestId('sw-feat-message')).toHaveText('已确认')
  // beforeChange 取消：resolve false 不提交
  const cancel = page.getByTestId('sw-feat-cancel')
  await cancel.click()
  await expect(cancel).toHaveAttribute('aria-busy', 'true')
  await expect(cancel).not.toHaveAttribute('aria-busy', 'true')
  await expect(cancel).toHaveAttribute('aria-checked', 'false')
  await expect(page.getByTestId('sw-feat-cancel-state')).toHaveText('关')
})

test('Form 基础：控件嵌入与标签渲染', async ({ page }) => {
  await page.goto('/demo/core/form/basic?theme=light')
  const form = page.getByTestId('form-basic')
  await expect(form.locator('.fit-form-item__label').first()).toContainText('收货人')
  await expect(form.locator('.fit-form-item__suffix').first()).toHaveText(':')
  await page.getByTestId('form-basic-delivery').click()
  await expect(page.getByTestId('form-basic-delivery')).toHaveAttribute('aria-checked', 'true')
  await page.getByTestId('form-basic-agree').click()
  await expect(page.getByTestId('form-basic-agree').locator('input')).toBeChecked()
})

test('Form 校验：失败提示 role=alert、修正后通过、clearValidate', async ({ page }) => {
  await page.goto('/demo/core/form/validate?theme=light')
  const nameItem = page
    .locator('.fit-form-item')
    .filter({ has: page.getByTestId('form-validate-name') })
  const emailItem = page
    .locator('.fit-form-item')
    .filter({ has: page.getByTestId('form-validate-email') })
  await page.getByTestId('form-validate-submit').click()
  await expect(page.getByTestId('form-validate-result')).toHaveText('校验失败')
  await expect(nameItem.locator('.fit-form-item__error')).toHaveText('请输入姓名')
  await expect(nameItem.locator('.fit-form-item__error')).toHaveAttribute('role', 'alert')
  await expect(emailItem.locator('.fit-form-item__error')).toHaveText('请输入邮箱')
  // 修正姓名：min 规则失败 → 满足后错误消失
  await page.getByTestId('form-validate-name').fill('张')
  await page.getByTestId('form-validate-name').dispatchEvent('change')
  await expect(nameItem.locator('.fit-form-item__error')).toHaveText('姓名至少 2 个字符')
  await page.getByTestId('form-validate-name').fill('张三')
  await page.getByTestId('form-validate-name').dispatchEvent('change')
  await expect(nameItem.locator('.fit-form-item__error')).toHaveCount(0)
  await page.getByTestId('form-validate-email').fill('zhang@example.com')
  await page.getByTestId('form-validate-email').dispatchEvent('change')
  await page.getByTestId('form-validate-submit').click()
  await expect(page.getByTestId('form-validate-result')).toHaveText('校验通过')
  await expect(page.locator('.fit-form-item__error')).toHaveCount(0)
  // clearValidate：再次失败后一键清除
  await page.getByTestId('form-validate-email').fill('bad')
  await page.getByTestId('form-validate-email').dispatchEvent('change')
  await expect(emailItem.locator('.fit-form-item__error')).toHaveText('邮箱格式不正确')
  await page.getByTestId('form-validate-clear').click()
  await expect(page.locator('.fit-form-item__error')).toHaveCount(0)
})

test('Form 中文输入法：composition 期间不更新 model 也不触发校验', async ({ page }) => {
  await page.goto('/demo/core/form/validate?theme=light')
  const input = page.getByTestId('form-validate-name')
  const nameItem = page.locator('.fit-form-item').filter({ has: input })
  await input.focus()
  // 组合输入进行中：input 事件携带 isComposing，v-model 不更新、change 校验不触发
  await input.evaluate((el) => {
    el.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }))
    ;(el as HTMLInputElement).value = '张'
    el.dispatchEvent(new InputEvent('input', { bubbles: true, data: '张', isComposing: true }))
  })
  await expect(nameItem.locator('.fit-form-item__error')).toHaveCount(0)
  // 组合结束：v-model 此时才提交，change 触发校验（min=2 失败）
  await input.evaluate((el) => {
    el.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: '张' }))
    el.dispatchEvent(new Event('change', { bubbles: true }))
  })
  await expect(nameItem.locator('.fit-form-item__error')).toHaveText('姓名至少 2 个字符')
  // 第二段组合输入补全姓名：期间错误提示不被中间态扰动，结束后错误消失
  await input.evaluate((el) => {
    el.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }))
    ;(el as HTMLInputElement).value = '张三'
    el.dispatchEvent(new InputEvent('input', { bubbles: true, data: '三', isComposing: true }))
  })
  await expect(nameItem.locator('.fit-form-item__error')).toHaveText('姓名至少 2 个字符')
  await input.evaluate((el) => {
    el.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: '三' }))
    el.dispatchEvent(new Event('change', { bubbles: true }))
  })
  await expect(nameItem.locator('.fit-form-item__error')).toHaveCount(0)
})

test('Form 异步校验：失败/成功与防过期结果', async ({ page }) => {
  await page.goto('/demo/core/form/async-validate?theme=light')
  const input = page.getByTestId('form-async-username')
  const item = page.locator('.fit-form-item').filter({ has: input })
  await input.fill('admin')
  await input.dispatchEvent('change')
  await expect(item.locator('.fit-form-item__error')).toHaveText('用户名已被占用')
  await page.getByTestId('form-async-submit').click()
  await expect(page.getByTestId('form-async-result')).toHaveText('校验失败')
  await input.fill('alice')
  await input.dispatchEvent('change')
  await expect(item.locator('.fit-form-item__error')).toHaveCount(0)
  await page.getByTestId('form-async-submit').click()
  await expect(page.getByTestId('form-async-result')).toHaveText('校验通过')
  // 防过期：慢速 admin 校验未返回前输入 alice 并再次校验，旧结果不得写回
  await input.fill('admin')
  await input.dispatchEvent('change')
  await input.fill('alice')
  await input.dispatchEvent('change')
  await page.waitForTimeout(600)
  await expect(item.locator('.fit-form-item__error')).toHaveCount(0)
  await page.getByTestId('form-async-submit').click()
  await expect(page.getByTestId('form-async-result')).toHaveText('校验通过')
})

test('Form 重置：恢复注册时初始值快照并清除错误', async ({ page }) => {
  await page.goto('/demo/core/form/reset?theme=light')
  await expect(page.getByTestId('form-reset-state')).toHaveText('张三 / 28 / true')
  await page.getByTestId('form-reset-name').fill('')
  await page.getByTestId('form-reset-age').fill('15')
  await page.getByTestId('form-reset-subscribe').click()
  await page.getByTestId('form-reset-submit').click()
  await expect(page.getByTestId('form-reset-result')).toHaveText('校验失败')
  await expect(page.locator('.fit-form-item__error')).toHaveCount(2)
  // clearValidate 只清错误不动值
  await page.getByTestId('form-reset-clear').click()
  await expect(page.locator('.fit-form-item__error')).toHaveCount(0)
  await expect(page.getByTestId('form-reset-state')).toHaveText(' / 15 / false')
  // resetFields 恢复初始值（不删除 model 键）
  await page.getByTestId('form-reset-reset').click()
  await expect(page.getByTestId('form-reset-state')).toHaveText('张三 / 28 / true')
  await expect(page.getByTestId('form-reset-subscribe')).toHaveAttribute('aria-checked', 'true')
  await page.getByTestId('form-reset-submit').click()
  await expect(page.getByTestId('form-reset-result')).toHaveText('校验通过')
})

// 画廊侧交互（baseURL 覆盖为 component-gallery 宿主）：错误态表单与异步开关。
test.describe('画廊 C04 分片', () => {
  test.use({ baseURL: 'http://localhost:' + (process.env.FIT_GALLERY_TEST_PORT ?? 5310) })

  test('错误态表单挂载即校验并渲染 role=alert 提示', async ({ page }) => {
    await page.goto('/?theme=light')
    const form = page.getByTestId('gallery-form-error')
    await expect(form.locator('.fit-form-item__error')).toHaveCount(2)
    await expect(form.locator('.fit-form-item__error').first()).toHaveText('请输入姓名')
    await expect(form.locator('.fit-form-item__error').first()).toHaveAttribute('role', 'alert')
    await page.locator('#gallery-c04-name').fill('张三')
    await page.locator('#gallery-c04-email').fill('a@b.com')
    await expect(form.locator('.fit-form-item__error')).toHaveCount(2)
  })

  test('全选联动与异步确认开关', async ({ page }) => {
    await page.goto('/?theme=light')
    const checkAll = page.getByTestId('gallery-cb-check-all')
    await expect(page.getByTestId('gallery-cb-group-state')).toHaveText('北京')
    await expect(checkAll.locator('input')).toHaveAttribute('aria-checked', 'mixed')
    await checkAll.click()
    await expect(page.getByTestId('gallery-cb-group-state')).toHaveText('北京,上海,广州')
    await checkAll.click()
    await expect(page.getByTestId('gallery-cb-group-state')).toHaveText('空')
    const before = page.getByTestId('gallery-sw-before')
    await before.click()
    await expect(page.getByTestId('gallery-sw-before-state')).toHaveText('开')
    await expect(before).toHaveAttribute('aria-checked', 'true')
  })
})
