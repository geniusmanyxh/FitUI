import { fileURLToPath } from 'node:url'
import { expect, test } from '../../../internal/testing/src/playwright/index'

// 场景 9（计划 13.4）：Tabs 键盘操作 —— 跨组件组合：
// 方向键循环跳过禁用项、Home/End 首尾、焦点从 tab 进入面板内 Input/Button，
// 面板 v-show 切换保留输入状态。
const fixtureFile = fileURLToPath(new URL('../fixtures/integration/host.html', import.meta.url))
const hostUrl = `/@fs/${fixtureFile.replace(/\\/g, '/')}`

test('Tabs 键盘 × 面板交互控件：跳过禁用、焦点进出面板、切换保留输入', async ({ page }) => {
  await page.goto(`${hostUrl}?scene=tabs-keyboard&theme=light`)
  const homeTab = page.getByRole('tab', { name: '首页' })
  const formTab = page.getByRole('tab', { name: '表单' })
  const settingsTab = page.getByRole('tab', { name: '设置' })
  const aboutTab = page.getByRole('tab', { name: '关于' })
  const active = page.getByTestId('ig-tb-active')
  const input = page.getByTestId('ig-tb-input').locator('input')
  const formPane = page
    .locator('[role="tabpanel"]')
    .filter({ has: page.getByTestId('ig-tb-input') })

  await expect(settingsTab).toBeDisabled()
  // 方向键：首页 → 表单（激活 + 焦点）
  await homeTab.focus()
  await page.keyboard.press('ArrowRight')
  await expect(formTab).toBeFocused()
  await expect(formTab).toHaveAttribute('aria-selected', 'true')
  await expect(active).toHaveText('激活：form')

  // 焦点从 tab 进入面板：Tab → tabpanel → 面板内 Input
  await page.keyboard.press('Tab')
  await expect(formPane).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(input).toBeFocused()
  await input.fill('面板内输入')
  await expect(page.getByTestId('ig-tb-text')).toHaveText('面板内输入')
  // 面板内 Button 可交互
  await page.getByTestId('ig-tb-count-btn').click()
  await expect(page.getByTestId('ig-tb-count')).toHaveText('计数：1')

  // 方向键跳过禁用项：表单 → 关于（设置禁用被跳过）
  await formTab.focus()
  await page.keyboard.press('ArrowRight')
  await expect(aboutTab).toBeFocused()
  await expect(aboutTab).toHaveAttribute('aria-selected', 'true')
  // Home 回首页
  await page.keyboard.press('Home')
  await expect(homeTab).toBeFocused()
  await expect(active).toHaveText('激活：home')

  // 面板 v-show 切换：首页激活时表单面板隐藏，但输入状态保留
  await expect(formPane).toBeHidden()
  await formTab.click()
  await expect(formPane).toBeVisible()
  await expect(input).toHaveValue('面板内输入')
  await expect(page.getByTestId('ig-tb-count')).toHaveText('计数：1')
})
