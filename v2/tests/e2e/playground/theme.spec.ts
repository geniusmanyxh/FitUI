import { expect, test } from '../../../internal/testing/src/playwright/index'

// D02 交付项 2：?theme=light|dark 初始主题（缺省 light）；独立访问切换持久化 fit-theme。

test('?theme=dark 指定初始暗色主题', async ({ page }) => {
  await page.goto('/?theme=dark')
  await expect(page.locator('html')).toHaveAttribute('data-fit-theme', 'dark')
  await expect(page.locator('.fit-config-provider').first()).toHaveAttribute(
    'data-fit-theme',
    'dark',
  )
})

test('缺省初始主题为 light', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('data-fit-theme', 'light')
})

test('独立访问切换主题持久化到 fit-theme 并在刷新后保持', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: '切换主题' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-fit-theme', 'dark')
  expect(await page.evaluate(() => localStorage.getItem('fit-theme'))).toBe('dark')

  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-fit-theme', 'dark')
})

// 评审 minor#3：嵌入模式（有 parentOrigin）无 ?theme 时忽略 localStorage，
// 防闪烁脚本与 theme.ts 一致——html[data-fit-theme] 从未出现 dark（无首帧闪烁）。
test('嵌入模式无 ?theme 时忽略持久化 dark，始终为 light', async ({ page, baseURL }) => {
  await page.addInitScript(() => window.localStorage.setItem('fit-theme', 'dark'))
  await page.addInitScript(() => {
    // 记录每个任务结束时 html 上的主题值序列（同一任务内的瞬时中间值不会被绘制）
    const w = window as unknown as { __fitThemeHistory: string[] }
    w.__fitThemeHistory = []
    const record = () => {
      const value = document.documentElement?.getAttribute('data-fit-theme')
      if (value && w.__fitThemeHistory[w.__fitThemeHistory.length - 1] !== value) {
        w.__fitThemeHistory.push(value)
      }
    }
    new MutationObserver(record).observe(document, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['data-fit-theme'],
    })
    record()
  })
  const origin = new URL(baseURL!).origin
  await page.goto(`/demo/core/config-provider/basic?parentOrigin=${encodeURIComponent(origin)}`)
  await expect(page.locator('.cp-example').first()).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-fit-theme', 'light')
  expect(
    await page.evaluate(
      () => (window as unknown as { __fitThemeHistory: string[] }).__fitThemeHistory,
    ),
  ).toEqual(['light'])
})

test('URL 主题优先于持久化选择且不回写存储', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: '切换主题' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-fit-theme', 'dark')

  await page.goto('/?theme=light')
  await expect(page.locator('html')).toHaveAttribute('data-fit-theme', 'light')
  expect(await page.evaluate(() => localStorage.getItem('fit-theme'))).toBe('dark')
})
