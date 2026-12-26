import { fileURLToPath } from 'node:url'
import { expect, test } from '../../../internal/testing/src/playwright/index'

// 场景 1（计划 13.4）：Button 禁用与加载 —— 跨组件组合：
// ConfigProvider 尺寸继承 × ButtonGroup 禁用传导（显式 disabled=false 覆盖）× 加载拦截。
// 宿主：tests/e2e/fixtures/integration（经 playground dev server /@fs/ 通道服务）。
const fixtureFile = fileURLToPath(new URL('../fixtures/integration/host.html', import.meta.url))
const hostUrl = `/@fs/${fixtureFile.replace(/\\/g, '/')}`

test('Button 组合：Provider 尺寸继承 × 分组禁用传导 × 加载拦截与恢复', async ({ page }) => {
  await page.goto(`${hostUrl}?scene=button-group&theme=light`)
  const a = page.getByTestId('ig-btn-a')
  const b = page.getByTestId('ig-btn-b')
  const c = page.getByTestId('ig-btn-c')
  const count = page.getByTestId('ig-btn-count')
  await expect(count).toHaveText('点击：0')
  // Provider size=lg 经分组继承到子按钮
  await expect(a).toHaveClass(/fit-button--lg/)
  await expect(b).toHaveClass(/fit-button--lg/)
  // 分组禁用传导：a/b 原生禁用，显式 disabled=false 的 c 保持可用
  await page.getByTestId('ig-btn-toggle-group').click()
  await expect(a).toBeDisabled()
  await expect(b).toBeDisabled()
  await expect(c).toBeEnabled()
  await c.click()
  await expect(count).toHaveText('点击：1')
  // 解除分组禁用后恢复可点
  await page.getByTestId('ig-btn-toggle-group').click()
  await expect(a).toBeEnabled()
  await a.click()
  await expect(count).toHaveText('点击：2')
  // 加载拦截：loading 期间点击不重复入队，完成后计数只加一
  await b.click()
  await expect(page.getByTestId('ig-btn-loading-state')).toHaveText('加载中')
  await expect(b).toHaveAttribute('aria-busy', 'true')
  await b.click({ force: true })
  await expect(page.getByTestId('ig-btn-loading-state')).toHaveText('空闲')
  await expect(count).toHaveText('点击：3')
})
