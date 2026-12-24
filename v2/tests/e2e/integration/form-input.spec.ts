import { fileURLToPath } from 'node:url'
import { expect, test } from '../../../internal/testing/src/playwright/index'

// 场景 2+3（计划 13.4）：Input 中文输入法 / Form 校验及重置 —— 跨组件组合：
// Form × FitInput（IME composition 守卫）× InputNumber × Switch 校验触发、
// 失败汇总、resetFields 初始快照、Form disabled 传导。
// Select 搜索/选择/清空（场景 4）留待 C11 合并后补充（Q01 报告接线点）。
//
// 交互注意：change 触发的错误在输入框 blur 时会被清除（见 Q01 报告观察项 O-1），
// 错误 <p> 卸载引起布局位移。故点击动作按钮前先 blur 输入框让布局稳定，
// 避免 mousedown/mouseup 之间按钮位移导致真实鼠标点击落空。
const fixtureFile = fileURLToPath(new URL('../fixtures/integration/host.html', import.meta.url))
const hostUrl = `/@fs/${fixtureFile.replace(/\\/g, '/')}`

test('Form 组合：Input/InputNumber/Switch 校验触发、失败汇总与 clearValidate', async ({ page }) => {
  await page.goto(`${hostUrl}?scene=form-input&theme=light`)
  const nameInput = page.getByTestId('ig-form-name').locator('input')
  const nameItem = page.locator('.fit-form-item').filter({ has: nameInput })
  const state = page.getByTestId('ig-form-state')
  await expect(state).toHaveText('张三 / 28 / true')

  // 清空姓名：input 事件即触发 change 校验（required）
  await nameInput.fill('')
  await expect(nameItem.locator('.fit-form-item__error')).toHaveText('请输入姓名')
  // 单字符：min=2 失败
  await nameInput.fill('王')
  await expect(nameItem.locator('.fit-form-item__error')).toHaveText('姓名至少 2 个字符')
  await nameInput.blur()
  await page.getByTestId('ig-form-submit').click()
  await expect(page.getByTestId('ig-form-result')).toHaveText('校验失败')
  // 补全后全表通过；InputNumber 步进与 Switch 切换同步进 model
  await nameInput.fill('王五')
  await expect(nameItem.locator('.fit-form-item__error')).toHaveCount(0)
  await page.getByTestId('ig-form-age').getByRole('button', { name: '增加' }).click()
  await page.getByTestId('ig-form-subscribe').click()
  await expect(state).toHaveText('王五 / 29 / false')
  await page.getByTestId('ig-form-submit').click()
  await expect(page.getByTestId('ig-form-result')).toHaveText('校验通过')
  // clearValidate：再次失败后一键清除错误但保留值
  await nameInput.fill('')
  await expect(nameItem.locator('.fit-form-item__error')).toHaveText('请输入姓名')
  await nameInput.blur()
  await page.getByTestId('ig-form-clear').click()
  await expect(page.locator('.fit-form-item__error')).toHaveCount(0)
  await expect(state).toHaveText(' / 29 / false')
})

test('Form 中文输入法：FitInput composition 期间不更新 model 不触发校验', async ({ page }) => {
  await page.goto(`${hostUrl}?scene=form-input&theme=light`)
  const input = page.getByTestId('ig-form-name').locator('input')
  const nameItem = page.locator('.fit-form-item').filter({ has: input })
  const state = page.getByTestId('ig-form-state')
  await input.focus()
  // 组合进行中：isComposing 的 input 事件被守卫拦截，model 与校验均不动
  await input.evaluate((el) => {
    el.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }))
    ;(el as HTMLInputElement).value = '张'
    el.dispatchEvent(new InputEvent('input', { bubbles: true, data: '张', isComposing: true }))
  })
  await expect(state).toHaveText('张三 / 28 / true')
  await expect(nameItem.locator('.fit-form-item__error')).toHaveCount(0)
  // compositionend 一次性提交：min=2 校验此刻才触发
  await input.evaluate((el) => {
    el.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: '张' }))
  })
  await expect(state).toHaveText('张 / 28 / true')
  await expect(nameItem.locator('.fit-form-item__error')).toHaveText('姓名至少 2 个字符')
  // 第二段组合补全：期间错误不被中间态扰动，结束后消失
  await input.evaluate((el) => {
    el.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }))
    ;(el as HTMLInputElement).value = '张三'
    el.dispatchEvent(new InputEvent('input', { bubbles: true, data: '三', isComposing: true }))
  })
  await expect(nameItem.locator('.fit-form-item__error')).toHaveText('姓名至少 2 个字符')
  await input.evaluate((el) => {
    el.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: '三' }))
  })
  await expect(state).toHaveText('张三 / 28 / true')
  await expect(nameItem.locator('.fit-form-item__error')).toHaveCount(0)
})

test('Form resetFields：恢复初始快照并清除校验错误', async ({ page }) => {
  await page.goto(`${hostUrl}?scene=form-input&theme=light`)
  const nameInput = page.getByTestId('ig-form-name').locator('input')
  const state = page.getByTestId('ig-form-state')
  // 三个控件各改一笔，并制造一个校验错误
  await nameInput.fill('王五')
  await page.getByTestId('ig-form-age').getByRole('button', { name: '增加' }).click()
  await page.getByTestId('ig-form-subscribe').click()
  await expect(state).toHaveText('王五 / 29 / false')
  await nameInput.fill('')
  await expect(page.locator('.fit-form-item__error')).toHaveText('请输入姓名')
  await nameInput.blur()
  await page.getByTestId('ig-form-submit').click()
  await expect(page.getByTestId('ig-form-result')).toHaveText('校验失败')
  // 重置：值回初始快照、错误与结果清空、控件视觉同步
  await page.getByTestId('ig-form-reset').click()
  await expect(state).toHaveText('张三 / 28 / true')
  await expect(page.locator('.fit-form-item__error')).toHaveCount(0)
  await expect(page.getByTestId('ig-form-result')).toHaveText('')
  await expect(nameInput).toHaveValue('张三')
  await expect(page.getByTestId('ig-form-subscribe')).toHaveAttribute('aria-checked', 'true')
  await page.getByTestId('ig-form-submit').click()
  await expect(page.getByTestId('ig-form-result')).toHaveText('校验通过')
})

test('Form disabled 传导：Input/InputNumber/Switch 同步禁用与恢复', async ({ page }) => {
  await page.goto(`${hostUrl}?scene=form-input&theme=light`)
  const nameInput = page.getByTestId('ig-form-name').locator('input')
  const ageInput = page.getByTestId('ig-form-age').locator('input')
  const subscribe = page.getByTestId('ig-form-subscribe')
  await expect(nameInput).toBeEnabled()
  await page.getByTestId('ig-form-toggle-disabled').click()
  await expect(nameInput).toBeDisabled()
  await expect(ageInput).toBeDisabled()
  await expect(subscribe).toBeDisabled()
  await expect(page.getByTestId('ig-form-age').getByRole('button', { name: '增加' })).toBeDisabled()
  // 恢复后控件可交互
  await page.getByTestId('ig-form-toggle-disabled').click()
  await expect(nameInput).toBeEnabled()
  await expect(subscribe).toBeEnabled()
  await subscribe.click()
  await expect(page.getByTestId('ig-form-state')).toHaveText('张三 / 28 / false')
})
