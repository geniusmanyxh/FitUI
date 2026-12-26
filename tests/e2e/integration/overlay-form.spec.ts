import { fileURLToPath } from 'node:url'
import { expect, test } from '../../../internal/testing/src/playwright/index'

// 场景 5+6（计划 13.4）：Dialog 焦点循环 / Drawer×Dialog 嵌套 —— 跨组件组合：
// Drawer 内嵌 Form+Input（blur 校验），内层 Dialog 再嵌 Input 参与焦点圈定；
// ESC 顶层栈、滚动锁计数恢复、z-index 递增、逐层焦点还原。
// 打开触发统一 focus()+Enter，保证 WebKit 下打开前 activeElement 恒为触发按钮。
const fixtureFile = fileURLToPath(new URL('../fixtures/integration/host.html', import.meta.url))
const hostUrl = `/@fs/${fixtureFile.replace(/\\/g, '/')}`

test('Drawer 内 Form 与内层 Dialog：焦点圈定/ESC 顶层/滚动锁/焦点还原', async ({ page }) => {
  await page.goto(`${hostUrl}?scene=overlay-form&theme=light`)
  const outerTrigger = page.getByTestId('ig-ov-drawer-open')
  const drawer = page.getByTestId('ig-ov-drawer')
  const drawerPanel = drawer.locator('.fit-drawer__panel')
  const dialog = page.getByTestId('ig-ov-dialog')
  const dialogPanel = dialog.locator('.fit-dialog__panel')
  const innerTrigger = page.getByTestId('ig-ov-dialog-open')
  const state = page.getByTestId('ig-ov-state')
  const model = page.getByTestId('ig-ov-model')

  // 打开抽屉：面板聚焦、滚动锁生效
  await outerTrigger.focus()
  await page.keyboard.press('Enter')
  await expect(drawer).toBeVisible()
  await expect(drawerPanel).toBeFocused()
  await expect(state).toHaveText('抽屉开/内关')
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden')

  // 抽屉内 Form：blur 触发 required 校验，补全后清除（表单在浮层内正常工作）
  const nameInput = page.getByTestId('ig-ov-name').locator('input')
  const nameItem = page.locator('.fit-form-item').filter({ has: nameInput })
  await nameInput.focus()
  await nameInput.blur()
  await expect(nameItem.locator('.fit-form-item__error')).toHaveText('请输入姓名')
  await nameInput.fill('张三')
  await nameInput.blur()
  await expect(nameItem.locator('.fit-form-item__error')).toHaveCount(0)
  await expect(model).toHaveText('张三 / ')

  // 打开内层对话框：z-index 递增、面板聚焦、滚动锁计数未归零
  await innerTrigger.focus()
  await page.keyboard.press('Enter')
  await expect(dialog).toBeVisible()
  await expect(dialogPanel).toBeFocused()
  const zDrawer = Number(await drawer.evaluate((el) => (el as HTMLElement).style.zIndex))
  const zDialog = Number(await dialog.evaluate((el) => (el as HTMLElement).style.zIndex))
  expect(zDrawer).toBeGreaterThan(2000)
  expect(zDialog).toBeGreaterThan(zDrawer)
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden')

  // 焦点圈定：内层 Dialog 的 Input 参与 Tab 循环（close → input → cancel → confirm）
  const remarkInput = page.getByTestId('ig-ov-remark').locator('input')
  const close = dialog.locator('.fit-dialog__close')
  const confirm = dialog.locator('.fit-dialog__confirm')
  await page.keyboard.press('Shift+Tab')
  await expect(confirm).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(close).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(remarkInput).toBeFocused()
  // 浮层内 Input 可输入并同步 model
  await remarkInput.fill('备注内容')
  await expect(model).toHaveText('张三 / 备注内容')

  // ESC 只关最顶层：内层关、抽屉仍在、焦点还原内层触发器、滚动锁未释放
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(drawer).toBeVisible()
  await expect(innerTrigger).toBeFocused()
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden')
  // 再 ESC 关抽屉：焦点还原外层触发器、滚动锁恢复
  await page.keyboard.press('Escape')
  await expect(drawer).toBeHidden()
  await expect(outerTrigger).toBeFocused()
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('')
  await expect(state).toHaveText('抽屉关/内关')
})
