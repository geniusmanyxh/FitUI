import { expect, test } from '../../../internal/testing/src/playwright/index'

// C05 输入类组件 e2e：打 playground 独立演示页（/demo/core/<组件>/<示例>）。
// 覆盖受控输入、清空/密码切换/字数统计、formatter/parser、中文输入法组合输入、
// 数字步进/边界/键盘/清空策略与文本域 autosize。

test('Input：v-model 同步、尺寸类与禁用/只读', async ({ page }) => {
  await page.goto('/demo/core/input/basic?theme=light')
  const basic = page.getByTestId('input-basic')
  await basic.locator('input').fill('你好')
  await expect(page.getByTestId('input-basic-state')).toHaveText('你好')
  await expect(page.getByTestId('input-sm')).toHaveClass(/fit-input--sm/)
  await expect(page.getByTestId('input-md')).toHaveClass(/fit-input--md/)
  await expect(page.getByTestId('input-lg')).toHaveClass(/fit-input--lg/)
  await expect(page.getByTestId('input-disabled').locator('input')).toBeDisabled()
  const readonly = page.getByTestId('input-readonly').locator('input')
  await expect(readonly).toHaveAttribute('readonly', '')
  await readonly.focus()
  await expect(readonly).toBeFocused()
})

test('Input：clearable 悬停显示清空按钮，点击清空并聚焦', async ({ page }) => {
  await page.goto('/demo/core/input/features?theme=light')
  const target = page.getByTestId('input-clearable')
  const clear = target.getByRole('button', { name: '清空' })
  await expect(clear).toHaveCount(0)
  await target.hover()
  await expect(clear).toBeVisible()
  await clear.click()
  await expect(target.locator('input')).toHaveValue('')
  await expect(target.locator('input')).toBeFocused()
})

test('Input：showPassword 切换明文与 aria-label', async ({ page }) => {
  await page.goto('/demo/core/input/features?theme=light')
  const target = page.getByTestId('input-password')
  await expect(target.locator('input')).toHaveAttribute('type', 'password')
  const toggle = target.getByRole('button', { name: '显示密码' })
  await toggle.click()
  await expect(target.locator('input')).toHaveAttribute('type', 'text')
  await target.getByRole('button', { name: '隐藏密码' }).click()
  await expect(target.locator('input')).toHaveAttribute('type', 'password')
})

test('Input：字数统计与 formatter/parser', async ({ page }) => {
  await page.goto('/demo/core/input/features?theme=light')
  const limit = page.getByTestId('input-limit')
  await expect(limit.locator('.fit-input__count')).toHaveText('5 / 10')
  await limit.locator('input').fill('abcdefgh')
  await expect(limit.locator('.fit-input__count')).toHaveText('8 / 10')
  // formatter 展示千分位，parser 去逗号后回流 model
  const amount = page.getByTestId('input-formatter')
  await expect(amount.locator('input')).toHaveValue('1,000')
  await amount.locator('input').fill('2000')
  await expect(page.getByTestId('input-formatter-state')).toHaveText('2000')
  await expect(amount.locator('input')).toHaveValue('2,000')
})

test('Input：中文输入法 composition 期间不更新 model', async ({ page }) => {
  await page.goto('/demo/core/input/basic?theme=light')
  const input = page.getByTestId('input-basic').locator('input')
  await input.focus()
  await input.evaluate((el) => {
    el.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }))
    ;(el as HTMLInputElement).value = '你'
    el.dispatchEvent(new InputEvent('input', { bubbles: true, data: '你', isComposing: true }))
  })
  await expect(page.getByTestId('input-basic-state')).toHaveText('')
  await input.evaluate((el) => {
    el.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: '你' }))
  })
  await expect(page.getByTestId('input-basic-state')).toHaveText('你')
})

test('Input 表单：blur 必填校验与 email 格式校验', async ({ page }) => {
  await page.goto('/demo/core/input/form?theme=light')
  const name = page.getByTestId('input-form-name')
  const nameItem = page.locator('.fit-form-item').filter({ has: name })
  await name.locator('input').focus()
  await name.locator('input').blur()
  await expect(nameItem.locator('.fit-form-item__error')).toHaveText('请输入姓名')
  await expect(nameItem.locator('.fit-form-item__error')).toHaveAttribute('role', 'alert')
  await expect(name.locator('input')).toHaveAttribute('aria-invalid', 'true')
  await name.locator('input').fill('张三')
  await name.locator('input').blur()
  await expect(nameItem.locator('.fit-form-item__error')).toHaveCount(0)
  const email = page.getByTestId('input-form-email')
  const emailItem = page.locator('.fit-form-item').filter({ has: email })
  await email.locator('input').fill('bad')
  await expect(emailItem.locator('.fit-form-item__error')).toHaveText('邮箱格式不正确')
  await email.locator('input').fill('a@b.com')
  await expect(emailItem.locator('.fit-form-item__error')).toHaveCount(0)
})

test('InputNumber：步进按钮、边界禁用与键盘步进', async ({ page }) => {
  await page.goto('/demo/core/input-number/basic?theme=light')
  const target = page.getByTestId('in-basic')
  await expect(page.getByTestId('in-basic-state')).toHaveText('1')
  await target.getByRole('button', { name: '增加' }).click()
  await expect(page.getByTestId('in-basic-state')).toHaveText('2')
  await target.getByRole('button', { name: '减少' }).click()
  await expect(page.getByTestId('in-basic-state')).toHaveText('1')
  // 键盘 ArrowUp/ArrowDown
  await target.locator('input').focus()
  await page.keyboard.press('ArrowUp')
  await expect(page.getByTestId('in-basic-state')).toHaveText('2')
  await page.keyboard.press('ArrowDown')
  await expect(page.getByTestId('in-basic-state')).toHaveText('1')
  // 边界：min=0 时减少按钮禁用，max=10 时增加按钮禁用
  await target.getByRole('button', { name: '减少' }).click()
  await expect(target.getByRole('button', { name: '减少' })).toBeDisabled()
  await target.locator('input').fill('10')
  await target.locator('input').blur()
  await expect(target.getByRole('button', { name: '增加' })).toBeDisabled()
})

test('InputNumber：输入 blur 提交、clamp、非法值与清空策略', async ({ page }) => {
  await page.goto('/demo/core/input-number/basic?theme=light')
  const input = page.getByTestId('in-basic').locator('input')
  // 输入中不提交：state 不变
  await input.fill('99')
  await expect(page.getByTestId('in-basic-state')).toHaveText('1')
  await input.blur()
  await expect(page.getByTestId('in-basic-state')).toHaveText('10')
  // 非法值回退 min（min=0 有限）
  await input.fill('abc')
  await input.blur()
  await expect(page.getByTestId('in-basic-state')).toHaveText('0')
  // 清空 → valueOnClear 默认 null
  await input.fill('')
  await input.blur()
  await expect(page.getByTestId('in-basic-state')).toHaveText('空')
  await expect(input).toHaveValue('')
})

test('InputNumber：空值 textbox 语义，提交/清空切换 spinbutton', async ({ page }) => {
  await page.goto('/demo/core/input-number/basic?theme=light')
  const input = page.getByTestId('in-empty').locator('input')
  // 空值：textbox 且省略 value 系列 aria 属性
  await expect(input).toHaveAttribute('role', 'textbox')
  await expect(input).not.toHaveAttribute('aria-valuenow', /.*/)
  await expect(input).not.toHaveAttribute('aria-valuemin', /.*/)
  await expect(input).not.toHaveAttribute('aria-valuemax', /.*/)
  // 提交非空：恢复 spinbutton + aria-valuenow/valuemin/valuemax
  await input.fill('5')
  await input.blur()
  await expect(page.getByTestId('in-empty-state')).toHaveText('5')
  await expect(input).toHaveAttribute('role', 'spinbutton')
  await expect(input).toHaveAttribute('aria-valuenow', '5')
  await expect(input).toHaveAttribute('aria-valuemin', '0')
  await expect(input).toHaveAttribute('aria-valuemax', '10')
  // 再次清空：降级 textbox
  await input.fill('')
  await input.blur()
  await expect(page.getByTestId('in-empty-state')).toHaveText('空')
  await expect(input).toHaveAttribute('role', 'textbox')
  await expect(input).not.toHaveAttribute('aria-valuenow', /.*/)
})

test('InputNumber：右侧双按钮、无按钮与严格步进', async ({ page }) => {
  await page.goto('/demo/core/input-number/basic?theme=light')
  const right = page.getByTestId('in-right')
  await expect(right).toHaveClass(/is-controls-right/)
  await expect(right.getByRole('button', { name: '增加' })).toBeVisible()
  await expect(right.getByRole('button', { name: '减少' })).toBeVisible()
  const noControls = page.getByTestId('in-no-controls')
  await expect(noControls).toHaveClass(/is-without-controls/)
  await expect(noControls.locator('button')).toHaveCount(0)
  // stepStrictly：输入 5 blur 取整到 step=3 的倍数 6
  const strict = page.getByTestId('in-strict').locator('input')
  await strict.fill('5')
  await strict.blur()
  await expect(strict).toHaveValue('6')
})

test('InputNumber 表单：整数校验与 valueOnClear=min', async ({ page }) => {
  await page.goto('/demo/core/input-number/form?theme=light')
  const target = page.getByTestId('in-form-count')
  const item = page.locator('.fit-form-item').filter({ has: target })
  await target.locator('input').fill('2.5')
  await target.locator('input').blur()
  await expect(item.locator('.fit-form-item__error')).toHaveText('数量应为整数')
  await target.locator('input').fill('4')
  await target.locator('input').blur()
  await expect(item.locator('.fit-form-item__error')).toHaveCount(0)
  // 清空提交取下限 1，required 不报错
  await target.locator('input').fill('')
  await target.locator('input').blur()
  await expect(target.locator('input')).toHaveValue('1')
  await expect(item.locator('.fit-form-item__error')).toHaveCount(0)
})

test('Textarea：v-model 同步、rows 与禁用/只读', async ({ page }) => {
  await page.goto('/demo/core/textarea/basic?theme=light')
  const basic = page.getByTestId('ta-basic')
  await basic.locator('textarea').fill('多行内容')
  await expect(page.getByTestId('ta-basic-state')).toHaveText('多行内容')
  await expect(page.getByTestId('ta-rows').locator('textarea')).toHaveAttribute('rows', '4')
  await expect(page.getByTestId('ta-disabled').locator('textarea')).toBeDisabled()
  await expect(page.getByTestId('ta-readonly').locator('textarea')).toHaveAttribute('readonly', '')
  // 字数统计旧格式无空格
  await expect(page.getByTestId('ta-limit').locator('.fit-textarea__count')).toHaveText('4/100')
  // 原生 maxlength 硬限制：键入超过 100 字符被浏览器截断（与旧版语义一致）
  const limit = page.getByTestId('ta-limit').locator('textarea')
  await expect(limit).toHaveAttribute('maxlength', '100')
  await limit.fill('')
  await limit.pressSequentially('a'.repeat(105))
  expect((await limit.inputValue()).length).toBe(100)
})

test('Textarea：autosize 随内容增高并按 maxRows 截断', async ({ page }) => {
  await page.goto('/demo/core/textarea/autosize?theme=light')
  const free = page.getByTestId('ta-autosize').locator('textarea')
  const before = await free.boundingBox()
  await free.fill('第一行\n第二行\n第三行\n第四行\n第五行')
  const after = await free.boundingBox()
  expect(after!.height).toBeGreaterThan(before!.height)
  // maxRows=4：初始 7 行内容被截断到 4 行高度并出现纵向滚动
  const bounded = page.getByTestId('ta-autosize-range').locator('textarea')
  await expect(bounded).toHaveCSS('overflow-y', 'auto')
  const boundedBox = await bounded.boundingBox()
  await bounded.fill('第一行\n第二行')
  const shrunk = await bounded.boundingBox()
  expect(shrunk!.height).toBeLessThan(boundedBox!.height)
})

test('Textarea：中文输入法 composition 期间不更新 model', async ({ page }) => {
  await page.goto('/demo/core/textarea/basic?theme=light')
  const ta = page.getByTestId('ta-basic').locator('textarea')
  await ta.focus()
  await ta.evaluate((el) => {
    el.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }))
    ;(el as HTMLTextAreaElement).value = '备'
    el.dispatchEvent(new InputEvent('input', { bubbles: true, data: '备', isComposing: true }))
  })
  await expect(page.getByTestId('ta-basic-state')).toHaveText('')
  await ta.evaluate((el) => {
    el.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: '备' }))
  })
  await expect(page.getByTestId('ta-basic-state')).toHaveText('备')
})

test('Textarea 表单：blur 必填与 min 长度校验', async ({ page }) => {
  await page.goto('/demo/core/textarea/form?theme=light')
  const target = page.getByTestId('ta-form-remark')
  const item = page.locator('.fit-form-item').filter({ has: target })
  await target.locator('textarea').focus()
  await target.locator('textarea').blur()
  await expect(item.locator('.fit-form-item__error')).toHaveText('请输入备注')
  await target.locator('textarea').fill('ab')
  await expect(item.locator('.fit-form-item__error')).toHaveText('备注至少 5 个字符')
  await target.locator('textarea').fill('abcde')
  await expect(item.locator('.fit-form-item__error')).toHaveCount(0)
})

// 画廊侧交互（baseURL 覆盖为 component-gallery 宿主）：错误态表单与输入/步进联动。
test.describe('画廊 C05 分片', () => {
  test.use({ baseURL: 'http://localhost:' + (process.env.FIT_GALLERY_TEST_PORT ?? 5310) })

  test('错误态表单挂载即校验并渲染 role=alert 提示', async ({ page }) => {
    await page.goto('/?theme=light')
    const form = page.getByTestId('gallery-c05-form-error')
    await expect(form.locator('.fit-form-item__error')).toHaveCount(3)
    await expect(form.locator('.fit-form-item__error').first()).toHaveText('请输入姓名')
    await expect(form.locator('.fit-form-item__error').first()).toHaveAttribute('role', 'alert')
    await page.locator('#gallery-c05-name').fill('张三')
    await page.locator('#gallery-c05-name').blur()
    await expect(form.locator('.fit-form-item__error')).toHaveCount(2)
  })

  test('画廊清空按钮与步进联动', async ({ page }) => {
    await page.goto('/?theme=light')
    const clearable = page.getByTestId('gallery-input-clearable')
    await clearable.hover()
    await clearable.getByRole('button', { name: '清空' }).click()
    await expect(clearable.locator('input')).toHaveValue('')
    const counter = page.getByTestId('gallery-in-basic')
    await expect(page.getByTestId('gallery-in-state')).toHaveText('1')
    await counter.getByRole('button', { name: '增加' }).click()
    await expect(page.getByTestId('gallery-in-state')).toHaveText('2')
  })
})
