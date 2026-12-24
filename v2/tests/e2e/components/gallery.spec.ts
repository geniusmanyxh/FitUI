import { expect, test } from '../../../internal/testing/src/playwright/index'

// 画廊侧 spec：baseURL 覆盖为 component-gallery 宿主（ADR-003 第 4/5 节）。
test.use({ baseURL: 'http://localhost:' + (process.env.FIT_GALLERY_TEST_PORT ?? 5310) })

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'FitUI 组件画廊' })).toBeVisible()
})

test('点击计数与键盘 Enter/Space 触发', async ({ page }) => {
  const counter = page.getByTestId('gallery-counter')
  await expect(counter).toHaveText('点击次数：0')
  await counter.click()
  await expect(counter).toHaveText('点击次数：1')
  await counter.focus()
  await page.keyboard.press('Enter')
  await expect(counter).toHaveText('点击次数：2')
  await page.keyboard.press('Space')
  await expect(counter).toHaveText('点击次数：3')
})

test('disabled 原生禁用且阻断点击', async ({ page }) => {
  const disabled = page.getByTestId('gallery-disabled')
  await expect(disabled).toBeDisabled()
  // force 绕过可操作性检查：真实鼠标点击仍被原生 disabled 吞掉
  await disabled.click({ force: true })
  await expect(page.getByTestId('gallery-counter')).toHaveText('点击次数：0')
})

test('loading 切换：aria-busy/spinner 与点击阻断', async ({ page }) => {
  const target = page.getByTestId('gallery-loading-target')
  await expect(target).not.toHaveAttribute('aria-busy', 'true')

  await page.getByTestId('gallery-loading-toggle').click()
  await expect(target).toHaveAttribute('aria-busy', 'true')
  await expect(target).toHaveAttribute('aria-disabled', 'true')
  await expect(target).toHaveClass(/is-loading/)
  await expect(target.locator('svg.fit-button__spinner')).toBeVisible()
  // 合成 click 直达处理器：loading 守卫必须阻断
  await target.dispatchEvent('click')
  await expect(page.getByTestId('gallery-counter')).toHaveText('点击次数：0')

  await page.getByTestId('gallery-loading-toggle').click()
  await expect(target).not.toHaveAttribute('aria-busy', 'true')
  await expect(target.locator('svg.fit-button__spinner')).toHaveCount(0)
})

test('主题切换控件驱动 data-fit-theme 与真实配色', async ({ page }) => {
  const root = page.locator('main.fit-gallery')
  await expect(root).toHaveAttribute('data-fit-theme', 'light')
  const lightBg = await root.evaluate((el) => getComputedStyle(el).backgroundColor)

  await page.getByTestId('gallery-theme-toggle').click()
  await expect(root).toHaveAttribute('data-fit-theme', 'dark')
  const darkBg = await root.evaluate((el) => getComputedStyle(el).backgroundColor)
  expect(darkBg).not.toBe(lightBg)

  await page.getByTestId('gallery-theme-toggle').click()
  await expect(root).toHaveAttribute('data-fit-theme', 'light')
})

test('URL ?theme=dark 初始即暗色', async ({ page }) => {
  await page.goto('/?theme=dark')
  await expect(page.locator('main.fit-gallery')).toHaveAttribute('data-fit-theme', 'dark')
})

test('图标真实渲染：对象/注册表/可访问名称/尺寸', async ({ page }) => {
  const icon16 = page.getByTestId('gallery-icon-16')
  await expect(icon16.locator('path')).toHaveCount(1)
  expect((await icon16.boundingBox())?.width).toBe(16)
  expect((await page.getByTestId('gallery-icon-24').boundingBox())?.width).toBe(24)

  // 迁移 icon#2 替代：旧 color prop 移除，颜色经 currentColor 继承（fill 解析为当前文字色）
  const iconColor = await icon16.evaluate((el) => {
    const cs = getComputedStyle(el)
    return { fill: cs.fill, color: cs.color }
  })
  expect(iconColor.fill).toBe(iconColor.color)

  const labeled = page.getByTestId('gallery-icon-labeled')
  await expect(labeled).toHaveAttribute('role', 'img')
  await expect(labeled).toHaveAttribute('aria-label', '搜索')
  await expect(page.getByTestId('gallery-icon-14')).toHaveAttribute('aria-hidden', 'true')

  const registry = page.getByTestId('gallery-icon-registry')
  expect(await registry.locator('path, circle').count()).toBeGreaterThan(0)
})

test('尺寸档位与分组继承', async ({ page }) => {
  for (const [s, h] of [
    ['sm', 28],
    ['md', 36],
    ['lg', 44],
  ] as const) {
    expect((await page.getByTestId(`gallery-size-${s}`).boundingBox())?.height).toBe(h)
  }
  expect((await page.getByTestId('gallery-group-sm').boundingBox())?.height).toBe(28)
  expect((await page.getByTestId('gallery-group-lg').boundingBox())?.height).toBe(44)
})

test('Divider 语义与形态', async ({ page }) => {
  await expect(page.getByRole('separator')).toHaveCount(7)
  const vertical = page.locator('.fit-divider--vertical')
  await expect(vertical).toHaveCount(3)
  await expect(vertical.first()).toHaveAttribute('aria-orientation', 'vertical')
  await expect(page.locator('.fit-divider.is-with-text')).toHaveCount(3)
})
