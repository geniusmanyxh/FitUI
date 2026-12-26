import { fileURLToPath } from 'node:url'
import { expect, test } from '../../../internal/testing/src/playwright/index'

// 场景 10（计划 13.4）：Message 生命周期 —— 跨组件组合：
// Dialog 确认触发限时 success 自动销毁；常驻消息（duration=0）跨 Dialog 关闭存活；
// closeAll 批量清理；z-index 经 nextZIndex 按挂载序分配（宿主先挂载，Dialog 后开）。
const fixtureFile = fileURLToPath(new URL('../fixtures/integration/host.html', import.meta.url))
const hostUrl = `/@fs/${fixtureFile.replace(/\\/g, '/')}`

test('Message 生命周期：Dialog 确认自动销毁、常驻跨关闭存活、closeAll、层级分配', async ({
  page,
}) => {
  await page.goto(`${hostUrl}?scene=message-lifecycle&theme=light`)
  const host = page.locator('.fit-message-host')
  const dialog = page.getByTestId('ig-msg-dialog')
  const dialogTrigger = page.getByTestId('ig-msg-dialog-open')
  const messages = page.locator('.fit-message')

  // 宿主挂载即分配 z-index（>2000）
  const zHost = Number(await host.evaluate((el) => (el as HTMLElement).style.zIndex))
  expect(zHost).toBeGreaterThan(2000)

  // 打开 Dialog：后开者 z-index 更高（挂载序分配）
  await dialogTrigger.focus()
  await page.keyboard.press('Enter')
  await expect(dialog).toBeVisible()
  const zDialog = Number(await dialog.evaluate((el) => (el as HTMLElement).style.zIndex))
  expect(zDialog).toBeGreaterThan(zHost)

  // 确认：Dialog 关闭 + 限时 success 自动销毁
  await dialog.locator('.fit-dialog__confirm').click()
  await expect(dialog).toBeHidden()
  const successMsg = page.locator('.fit-message--success')
  await expect(successMsg).toBeVisible()
  await expect(successMsg).toContainText('保存成功')
  await expect(successMsg).toHaveCount(0, { timeout: 3000 })

  // 常驻消息在 Dialog 内 enqueue，Dialog 关闭后仍存活（duration=0 不自动销毁）
  await dialogTrigger.focus()
  await page.keyboard.press('Enter')
  await expect(dialog).toBeVisible()
  await page.getByTestId('ig-msg-enqueue').click()
  await dialog.locator('.fit-dialog__cancel').click()
  await expect(dialog).toBeHidden()
  const persistent = page.locator('.fit-message').filter({ hasText: '待办提醒' })
  await expect(persistent).toBeVisible()
  // 单条关闭
  await persistent.locator('.fit-message__close').click()
  await expect(messages).toHaveCount(0)

  // closeAll 批量清理
  await page.getByTestId('ig-msg-persistent').click()
  await page.getByTestId('ig-msg-persistent').click()
  await expect(messages).toHaveCount(2)
  await page.getByTestId('ig-msg-close-all').click()
  await expect(messages).toHaveCount(0)
})
