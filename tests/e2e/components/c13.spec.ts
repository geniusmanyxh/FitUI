import { expect, test } from '../../../internal/testing/src/playwright/index'

// C13 FitForm 表单能力增强 e2e：嵌套/数组路径、动态规则、关联校验、异步竞态、
// Dialog/Drawer 内表单联动与 readonly 上下文（Chromium desktop-1440 + mobile-390）。

test('Form 嵌套字段路径：校验、错误提示与重置', async ({ page }) => {
  await page.goto('/demo/core/form/nested?theme=light')
  const form = page.getByTestId('form-nested')
  await expect(form).toBeVisible()
  const cityInput = page.getByTestId('form-nested-city').locator('input')
  const zipInput = page.getByTestId('form-nested-zip').locator('input')
  const cityItem = form
    .locator('.fit-form-item')
    .filter({ has: page.getByTestId('form-nested-city') })
  const zipItem = form
    .locator('.fit-form-item')
    .filter({ has: page.getByTestId('form-nested-zip') })
  await cityInput.fill('')
  await zipInput.fill('abc')
  await page.getByTestId('form-nested-submit').click()
  await expect(page.getByTestId('form-nested-result')).toHaveText('校验失败')
  await expect(cityItem.locator('.fit-form-item__error')).toHaveText('请输入城市')
  await expect(zipItem.locator('.fit-form-item__error')).toHaveText('邮编需为 6 位数字')
  await cityInput.fill('上海')
  await zipInput.fill('200000')
  await page.getByTestId('form-nested-submit').click()
  await expect(page.getByTestId('form-nested-result')).toHaveText('校验通过')
  await expect(form.locator('.fit-form-item__error')).toHaveCount(0)
  await cityInput.fill('广州')
  await page.getByTestId('form-nested-reset').click()
  await expect(cityInput).toHaveValue('北京')
  await expect(zipInput).toHaveValue('100000')
})

test('Form 数组字段：动态增删、数组整体规则与子项规则并存', async ({ page }) => {
  await page.goto('/demo/core/form/array?theme=light')
  const form = page.getByTestId('form-array')
  await expect(form).toBeVisible()
  await page.getByTestId('form-array-submit').click()
  await expect(page.getByTestId('form-array-result')).toHaveText('校验通过')
  // 子项规则失败
  await page.getByTestId('form-array-item-0').locator('input').fill('')
  await page.getByTestId('form-array-submit').click()
  await expect(page.getByTestId('form-array-result')).toHaveText('校验失败')
  await expect(form.locator('.fit-form-item__error')).toHaveText(['请输入项目名称'])
  // 重置恢复注册时初始值
  await page.getByTestId('form-array-item-0').locator('input').fill('变更')
  await page.getByTestId('form-array-reset').click()
  await expect(page.getByTestId('form-array-item-0').locator('input')).toHaveValue('需求调研')
  // 删除首项：剩余项索引前移
  await page.getByTestId('form-array-remove-0').click()
  await expect(page.getByTestId('form-array-item-0').locator('input')).toHaveValue('方案设计')
  // 删除全部：数组整体规则 min 失败
  await page.getByTestId('form-array-remove-0').click()
  await page.getByTestId('form-array-submit').click()
  await expect(page.getByTestId('form-array-result')).toHaveText('校验失败')
  await expect(form.locator('.fit-form-item__error')).toHaveText(['项目数量需为 1-3 个'])
  // 添加 3 项：子项规则失败，填满后通过
  await page.getByTestId('form-array-add').click()
  await page.getByTestId('form-array-add').click()
  await page.getByTestId('form-array-add').click()
  await page.getByTestId('form-array-submit').click()
  await expect(page.getByTestId('form-array-result')).toHaveText('校验失败')
  await expect(form.locator('.fit-form-item__error')).toHaveText([
    '请输入项目名称',
    '请输入项目名称',
    '请输入项目名称',
  ])
  for (let index = 0; index < 3; index++) {
    await page
      .getByTestId(`form-array-item-${index}`)
      .locator('input')
      .fill(`项目 ${index + 1}`)
  }
  await page.getByTestId('form-array-submit').click()
  await expect(page.getByTestId('form-array-result')).toHaveText('校验通过')
  // 方括号路径 validateField 归一化匹配
  await page.getByTestId('form-array-validate-first').click()
  await expect(page.getByTestId('form-array-result')).toHaveText('第 1 项通过')
})

test('Form 动态规则：条件规则与 required 星号同步', async ({ page }) => {
  await page.goto('/demo/core/form/dynamic-rules?theme=light')
  const form = page.getByTestId('form-dynamic-rules')
  await expect(form).toBeVisible()
  const contactItem = form
    .locator('.fit-form-item')
    .filter({ has: page.getByTestId('form-dynamic-contact') })
  const codeItem = form
    .locator('.fit-form-item')
    .filter({ has: page.getByTestId('form-dynamic-code') })
  await expect(contactItem).not.toHaveClass(/is-required/)
  await page.getByTestId('form-dynamic-submit').click()
  await expect(page.getByTestId('form-dynamic-result')).toHaveText('校验通过')
  await page.getByTestId('form-dynamic-notify').click()
  await expect(contactItem).toHaveClass(/is-required/)
  await expect(codeItem).toHaveClass(/is-required/)
  await page.getByTestId('form-dynamic-submit').click()
  await expect(page.getByTestId('form-dynamic-result')).toHaveText('校验失败')
  await expect(contactItem.locator('.fit-form-item__error')).toHaveText('开启通知后请填写联系方式')
  await expect(codeItem.locator('.fit-form-item__error')).toHaveText('开启通知后请填写验证码')
  await page.getByTestId('form-dynamic-contact').locator('input').fill('a@b.com')
  await page.getByTestId('form-dynamic-code').locator('input').fill('1234')
  await page.getByTestId('form-dynamic-submit').click()
  await expect(page.getByTestId('form-dynamic-result')).toHaveText('校验通过')
  await page.getByTestId('form-dynamic-notify').click()
  await expect(contactItem).not.toHaveClass(/is-required/)
  await page.getByTestId('form-dynamic-contact').locator('input').fill('')
  await page.getByTestId('form-dynamic-submit').click()
  await expect(page.getByTestId('form-dynamic-result')).toHaveText('校验通过')
})

test('Form 关联校验：dependencies 自动重校验与 validator 上下文', async ({ page }) => {
  await page.goto('/demo/core/form/dependencies?theme=light')
  const form = page.getByTestId('form-dependencies')
  await expect(form).toBeVisible()
  const passwordInput = page.getByTestId('form-dependencies-password').locator('input')
  const confirmInput = page.getByTestId('form-dependencies-confirm').locator('input')
  const confirmItem = form
    .locator('.fit-form-item')
    .filter({ has: page.getByTestId('form-dependencies-confirm') })
  await passwordInput.fill('abc')
  await expect(confirmItem.locator('.fit-form-item__error')).toHaveText('请再次输入密码')
  await confirmInput.fill('xyz')
  await expect(confirmItem.locator('.fit-form-item__error')).toHaveText('两次输入的密码不一致')
  // 修改密码为一致：依赖字段变化自动重校验，错误自动清除
  await passwordInput.fill('xyz')
  await expect(confirmItem.locator('.fit-form-item__error')).toHaveCount(0)
  // 再次修改密码为不一致：错误自动出现
  await passwordInput.fill('abc')
  await expect(confirmItem.locator('.fit-form-item__error')).toHaveText('两次输入的密码不一致')
  await confirmInput.fill('abc')
  await page.getByTestId('form-dependencies-submit').click()
  await expect(page.getByTestId('form-dependencies-result')).toHaveText('校验通过')
})

test('Form 异步竞态：慢速旧校验结果不覆盖最新输入', async ({ page }) => {
  await page.goto('/demo/core/form/async-race?theme=light')
  const form = page.getByTestId('form-async-race')
  await expect(form).toBeVisible()
  const input = page.getByTestId('form-async-race-username').locator('input')
  const item = form
    .locator('.fit-form-item')
    .filter({ has: page.getByTestId('form-async-race-username') })
  await input.fill('taken')
  await input.fill('free')
  await expect(item.locator('.fit-form-item__error')).toHaveCount(0)
  await page.waitForTimeout(500)
  await expect(item.locator('.fit-form-item__error')).toHaveCount(0)
  await input.fill('taken')
  await expect(item.locator('.fit-form-item__error')).toHaveText('用户名已被占用', {
    timeout: 2000,
  })
  await page.getByTestId('form-async-race-submit').click()
  await expect(page.getByTestId('form-async-race-result')).toHaveText('校验失败')
  await input.fill('free')
  await expect(item.locator('.fit-form-item__error')).toHaveCount(0)
  await page.getByTestId('form-async-race-submit').click()
  await expect(page.getByTestId('form-async-race-result')).toHaveText('校验通过')
})

test('Form 在 Dialog 内：校验失败定位首个错误字段、关闭后重置', async ({ page }) => {
  await page.goto('/demo/core/form/dialog-form?theme=light')
  await page.getByTestId('form-dialog-open').click()
  const dialog = page.locator('.fit-dialog')
  await expect(dialog).toBeVisible()
  const nameInput = dialog.getByTestId('form-dialog-field-name').locator('input')
  await expect(nameInput).toHaveValue('张三')
  await nameInput.fill('')
  await dialog.evaluate((el) => {
    el.scrollTop = el.scrollHeight
  })
  await expect.poll(() => dialog.evaluate((el) => el.scrollTop)).toBeGreaterThan(0)
  await dialog.getByTestId('form-dialog-submit').click()
  await expect(page.getByTestId('form-dialog-state')).toContainText('校验失败')
  await expect(dialog.locator('.fit-form-item__error')).toHaveText('请输入姓名')
  await expect(nameInput).toBeFocused()
  await expect.poll(() => dialog.evaluate((el) => el.scrollTop)).toBeLessThan(50)
  await nameInput.fill('李四')
  await dialog.getByTestId('form-dialog-submit').click()
  await expect(dialog).toBeHidden()
  await expect(page.getByTestId('form-dialog-state')).toContainText('校验通过')
  await page.getByTestId('form-dialog-open').click()
  await expect(dialog).toBeVisible()
  await expect(nameInput).toHaveValue('张三')
  await expect(dialog.locator('.fit-form-item__error')).toHaveCount(0)
  await nameInput.fill('临时')
  await dialog.getByTestId('form-dialog-cancel').click()
  await expect(dialog).toBeHidden()
  await page.getByTestId('form-dialog-open').click()
  await expect(nameInput).toHaveValue('张三')
})

test('Form 在 Drawer 内：校验失败定位首个错误字段、关闭后重置', async ({ page }) => {
  await page.goto('/demo/core/form/drawer-form?theme=light')
  await page.getByTestId('form-drawer-open').click()
  const drawer = page.locator('.fit-drawer')
  await expect(drawer).toBeVisible()
  const body = drawer.locator('.fit-drawer__body')
  const nameInput = drawer.getByTestId('form-drawer-field-name').locator('input')
  await expect(nameInput).toHaveValue('张三')
  await nameInput.fill('')
  await body.evaluate((el) => {
    el.style.maxHeight = '240px'
    el.scrollTop = el.scrollHeight
  })
  await expect.poll(() => body.evaluate((el) => el.scrollTop)).toBeGreaterThan(0)
  await drawer.getByTestId('form-drawer-submit').click()
  await expect(page.getByTestId('form-drawer-state')).toContainText('校验失败')
  await expect(drawer.locator('.fit-form-item__error')).toHaveText('请输入姓名')
  await expect(nameInput).toBeFocused()
  await expect.poll(() => body.evaluate((el) => el.scrollTop)).toBeLessThan(50)
  await nameInput.fill('王五')
  await drawer.getByTestId('form-drawer-submit').click()
  await expect(drawer).toBeHidden()
  await expect(page.getByTestId('form-drawer-state')).toContainText('校验通过')
  await page.getByTestId('form-drawer-open').click()
  await expect(drawer).toBeVisible()
  await expect(nameInput).toHaveValue('张三')
  await expect(drawer.locator('.fit-form-item__error')).toHaveCount(0)
})

test('Form readonly 上下文：传导到控件并可切换', async ({ page }) => {
  await page.goto('/demo/core/form/readonly?theme=light')
  const form = page.getByTestId('form-readonly')
  await expect(form).toBeVisible()
  await expect(form).toHaveClass(/is-readonly/)
  await expect(page.getByTestId('form-readonly-state')).toHaveText('只读模式')
  const input = page.getByTestId('form-readonly-input').locator('input')
  await expect(input).toHaveAttribute('readonly', '')
  await expect(page.getByTestId('form-readonly-textarea').locator('textarea')).toHaveAttribute(
    'readonly',
    '',
  )
  await expect(page.getByTestId('form-readonly-number').locator('input')).toHaveAttribute(
    'readonly',
    '',
  )
  const checkbox = page.getByTestId('form-readonly-checkbox')
  await expect(checkbox).toHaveClass(/is-readonly/)
  await expect(checkbox.locator('input')).toHaveAttribute('aria-readonly', 'true')
  const radio = page.getByTestId('form-readonly-radio')
  await expect(radio).toHaveClass(/is-readonly/)
  await expect(radio.locator('input')).toHaveAttribute('aria-disabled', 'true')
  const sw = page.getByTestId('form-readonly-switch')
  await expect(sw).toHaveClass(/is-readonly/)
  await expect(sw).toHaveAttribute('aria-readonly', 'true')
  const date = page.getByTestId('form-readonly-date')
  await expect(date).toHaveClass(/is-readonly/)
  await date.locator('.fit-date-picker__trigger').click()
  await expect(date.locator('.fit-date-picker__trigger')).toHaveAttribute('aria-expanded', 'false')
  const range = page.getByTestId('form-readonly-range')
  await expect(range).toHaveClass(/is-readonly/)
  await range.locator('.fit-date-range-picker__trigger').click()
  await expect(range.locator('.fit-date-range-picker__trigger')).toHaveAttribute(
    'aria-expanded',
    'false',
  )
  const time = page.getByTestId('form-readonly-time')
  await expect(time).toHaveClass(/is-readonly/)
  await time.locator('.fit-time-picker__trigger').click()
  await expect(time.locator('.fit-time-picker__trigger')).toHaveAttribute('aria-expanded', 'false')
  const upload = page.getByTestId('form-readonly-upload')
  await expect(upload).toHaveClass(/is-readonly/)
  await expect(upload.locator('.fit-upload__trigger')).toBeDisabled()
  // 切换为可编辑
  await page.getByTestId('form-readonly-toggle').click()
  await expect(page.getByTestId('form-readonly-state')).toHaveText('可编辑模式')
  await expect(form).not.toHaveClass(/is-readonly/)
  await expect(input).not.toHaveAttribute('readonly', '')
  await expect(upload.locator('.fit-upload__trigger')).toBeEnabled()
  await date.locator('.fit-date-picker__trigger').click()
  await expect(date.locator('.fit-date-picker__trigger')).toHaveAttribute('aria-expanded', 'true')
  await page.keyboard.press('Escape')
})
