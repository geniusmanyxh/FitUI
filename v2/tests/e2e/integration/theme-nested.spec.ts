import { fileURLToPath } from 'node:url'
import { expect, test } from '../../../internal/testing/src/playwright/index'

// 场景 11（计划 13.4）：ConfigProvider 暗色子树 —— 跨组件组合：
// 外层暗色 Provider 内嵌套亮色 Provider；MessageHost/Dialog 经 teleportProps 继承
// 各自所在 Provider 的主题与品牌色；外层主题切换时嵌套亮色局部覆盖保持不变。
const fixtureFile = fileURLToPath(new URL('../fixtures/integration/host.html', import.meta.url))
const hostUrl = `/@fs/${fixtureFile.replace(/\\/g, '/')}`

test('ConfigProvider 嵌套主题：暗色子树/亮色覆盖/MessageHost 与 Dialog 主题继承', async ({
  page,
}) => {
  await page.goto(`${hostUrl}?scene=theme-nested&theme=light`)
  const outer = page.getByTestId('ig-th-outer')
  const inner = page.getByTestId('ig-th-inner')
  const darkBtn = page.getByTestId('ig-th-dark-btn')
  const lightBtn = page.getByTestId('ig-th-light-btn')
  const host = page.locator('.fit-message-host')
  const dialog = page.getByTestId('ig-th-dialog')

  // 外层暗色、嵌套亮色局部覆盖
  await expect(outer).toHaveAttribute('data-fit-theme', 'dark')
  await expect(inner).toHaveAttribute('data-fit-theme', 'light')
  // 品牌色经 --fit-color-primary 传导到 solid 按钮背景
  await expect(darkBtn).toHaveCSS('background-color', 'rgb(230, 57, 70)')
  await expect(lightBtn).toHaveCSS('background-color', 'rgb(42, 157, 143)')

  // MessageHost 在暗色子树内：Teleport 到 body 仍继承暗色主题
  await expect(host).toHaveAttribute('data-fit-theme', 'dark')
  await page.getByTestId('ig-th-msg').click()
  await expect(host.locator('.fit-message')).toContainText('暗色子树消息')
  await expect(host).toHaveAttribute('data-fit-theme', 'dark')

  // Dialog 从嵌套亮色子树打开：继承亮色主题与品牌色 #2a9d8f
  await page.getByTestId('ig-th-dialog-open').focus()
  await page.keyboard.press('Enter')
  await expect(dialog).toBeVisible()
  await expect(dialog).toHaveAttribute('data-fit-theme', 'light')
  const dialogPrimary = await dialog.evaluate((el) =>
    getComputedStyle(el).getPropertyValue('--fit-color-primary').trim(),
  )
  expect(dialogPrimary.toLowerCase()).toContain('2a9d8f')
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()

  // 外层主题切换：外层变亮色，嵌套亮色局部覆盖不变，主色按钮背景仍为各自品牌色
  await page.getByTestId('ig-th-toggle').click()
  await expect(outer).toHaveAttribute('data-fit-theme', 'light')
  await expect(inner).toHaveAttribute('data-fit-theme', 'light')
  await expect(darkBtn).toHaveCSS('background-color', 'rgb(230, 57, 70)')
  await expect(lightBtn).toHaveCSS('background-color', 'rgb(42, 157, 143)')
  // MessageHost 随外层 Provider 主题切换为亮色
  await expect(host).toHaveAttribute('data-fit-theme', 'light')
})
