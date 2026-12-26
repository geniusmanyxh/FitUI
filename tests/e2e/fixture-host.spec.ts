import { fileURLToPath } from 'node:url'
import { expect, test } from '../../internal/testing/src/playwright/index'

// 通过 vite dev server 的 /@fs/ 通道访问 tests/e2e/fixtures 下的静态宿主页面。
const fixtureFile = fileURLToPath(new URL('./fixtures/static-host.html', import.meta.url))
const fixtureUrl = `/@fs/${fixtureFile.replace(/\\/g, '/')}`

test('静态宿主夹具可被 dev server 服务并响应交互', async ({ page }) => {
  await page.goto(fixtureUrl)

  await expect(page.getByRole('heading', { name: 'FitUI 测试宿主' })).toBeVisible()
  const button = page.getByRole('button', { name: /count/ })
  await expect(button).toHaveText('count: 0')
  await button.click()
  await expect(button).toHaveText('count: 1')
})

test('静态宿主支持 data-fit-theme 暗色切换', async ({ page }) => {
  await page.goto(`${fixtureUrl}?theme=dark`)
  await expect(page.locator('html')).toHaveAttribute('data-fit-theme', 'dark')
})
