import { fileURLToPath } from 'node:url'
import { expect, test } from '../../../internal/testing/src/playwright/index'

// 场景 7（计划 13.4）：Dropdown 外部点击关闭 —— 跨组件组合：
// Dialog 内嵌 Dropdown 与 Input。点击菜单外（Dialog 内 Input）只关菜单不关 Dialog；
// ESC 顶层栈先关菜单；菜单项 command 在浮层内正常广播。
const fixtureFile = fileURLToPath(new URL('../fixtures/integration/host.html', import.meta.url))
const hostUrl = `/@fs/${fixtureFile.replace(/\\/g, '/')}`

test('Dialog 内 Dropdown：外部点击只关菜单、ESC 顶层、command 广播', async ({ page }) => {
  await page.goto(`${hostUrl}?scene=dropdown-overlay&theme=light`)
  const dialogTrigger = page.getByTestId('ig-dd-dialog-open')
  const dialog = page.getByTestId('ig-dd-dialog')
  const trigger = page.locator('[data-testid="ig-dd-dropdown"] .fit-dropdown__trigger')
  const menu = page.locator('.fit-dropdown__menu:visible')
  const input = page.getByTestId('ig-dd-input').locator('input')

  await dialogTrigger.focus()
  await page.keyboard.press('Enter')
  await expect(dialog).toBeVisible()

  // 打开菜单：Teleport 到 body，z-index 高于 Dialog
  await trigger.click()
  await expect(menu).toBeVisible()
  await expect(trigger).toHaveAttribute('aria-expanded', 'true')
  const zDialog = Number(await dialog.evaluate((el) => (el as HTMLElement).style.zIndex))
  const zMenu = Number(await menu.evaluate((el) => (el as HTMLElement).style.zIndex))
  expect(zMenu).toBeGreaterThan(zDialog)

  // 外部点击（Dialog 内 Input）：只关菜单，Dialog 仍在，Input 获得焦点可输入
  await input.click()
  await expect(menu).toBeHidden()
  await expect(dialog).toBeVisible()
  await expect(input).toBeFocused()
  await input.fill('外部点击后输入')
  await expect(page.getByTestId('ig-dd-text')).toHaveText('外部点击后输入')

  // ESC 顶层栈：先关菜单不关 Dialog，焦点还原触发器
  await trigger.click()
  await expect(menu).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(menu).toBeHidden()
  await expect(dialog).toBeVisible()
  await expect(trigger).toBeFocused()

  // 菜单项 command：浮层内广播，点选后菜单关闭、Dialog 仍在
  await trigger.click()
  await expect(menu).toBeVisible()
  await page.getByTestId('ig-dd-edit').click()
  await expect(page.getByTestId('ig-dd-command')).toHaveText('最近命令：edit')
  await expect(menu).toBeHidden()
  await expect(dialog).toBeVisible()

  // 再 ESC 才关 Dialog
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
})
