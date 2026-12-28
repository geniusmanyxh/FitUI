import { expect, test } from '../../../internal/testing/src/playwright/index'

// B06 FitGrid / FitGridItem e2e：打 playground 独立演示页（/demo/core/grid/<示例>）。
// 覆盖基础布局、跨列/偏移、响应式断点、间距、嵌套、条件渲染、明暗主题与移动端适配。

type Box = { x: number; y: number; width: number; height: number }
type Boxable = { boundingBox: () => Promise<Box | null> }

async function box(locator: Boxable): Promise<Box> {
  const result = await locator.boundingBox()
  expect(result, 'boundingBox 不应为 null').not.toBeNull()
  return result as Box
}

function expectClose(actual: number, expected: number, tolerance = 1): void {
  expect(
    Math.abs(actual - expected),
    `${actual.toFixed(2)} 应接近 ${expected.toFixed(2)}（容差 ${tolerance}px）`,
  ).toBeLessThanOrEqual(tolerance)
}

async function settle(page: {
  evaluate: (fn: () => Promise<void>) => Promise<unknown>
}): Promise<void> {
  await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())))
}

test('Grid：基础栅格、跨列与偏移布局', async ({ page }) => {
  await page.goto('/demo/core/grid/basic?theme=light')
  await expect(page.getByTestId('grid-basic-example')).toBeVisible()

  const grid = page.getByTestId('grid-basic')
  await expect(grid).toHaveClass(/fit-grid--cols-3/)
  await expect(grid).toHaveClass(/fit-grid--row-gap-md/)
  await expect(grid).toHaveClass(/fit-grid--column-gap-md/)
  await expect(grid).toHaveCSS('display', 'grid')
  await expect(grid).toHaveCSS('column-gap', '12px')
  await expect(grid).toHaveCSS('row-gap', '12px')
  const items = grid.locator(':scope > .fit-grid-item')
  await expect(items).toHaveCount(6)
  const i0 = await box(items.nth(0))
  const i1 = await box(items.nth(1))
  const i2 = await box(items.nth(2))
  const i3 = await box(items.nth(3))
  expectClose(i0.y, i1.y)
  expectClose(i1.y, i2.y)
  expect(i3.y).toBeGreaterThan(i0.y)
  expectClose(i1.x - (i0.x + i0.width), 12)
  expectClose(i2.x - (i1.x + i1.width), 12)

  // 跨列：12 列栅格中 span 12 / 6 / 4 的宽度与换行
  const spanGrid = page.getByTestId('grid-basic-span')
  await expect(spanGrid).toHaveClass(/fit-grid--cols-12/)
  await expect(spanGrid).toHaveCSS('column-gap', '8px')
  const spanGridBox = await box(spanGrid)
  const span12 = await box(page.getByTestId('grid-basic-span-12'))
  const span6a = await box(page.getByTestId('grid-basic-span-6-a'))
  const span6b = await box(page.getByTestId('grid-basic-span-6-b'))
  const span4a = await box(page.getByTestId('grid-basic-span-4-a'))
  const span4b = await box(page.getByTestId('grid-basic-span-4-b'))
  const span4c = await box(page.getByTestId('grid-basic-span-4-c'))
  expectClose(span12.width, spanGridBox.width)
  expectClose(span6a.width, (spanGridBox.width - 8) / 2)
  expectClose(span6b.x - (span6a.x + span6a.width), 8)
  expectClose(span6a.y, span6b.y)
  expectClose(span4a.width, (spanGridBox.width - 16) / 3)
  expectClose(span4b.x - (span4a.x + span4a.width), 8)
  expectClose(span4c.x - (span4b.x + span4b.width), 8)
  expectClose(span4a.y, span4b.y)
  expectClose(span4b.y, span4c.y)
  expect(span4a.y).toBeGreaterThan(span6a.y)

  // 偏移：offset 4 / 8 与居中 / 右半区
  const offsetGrid = page.getByTestId('grid-basic-offset')
  const offsetGridBox = await box(offsetGrid)
  const o0 = await box(page.getByTestId('grid-basic-offset-0'))
  const o4 = await box(page.getByTestId('grid-basic-offset-4'))
  const o8 = await box(page.getByTestId('grid-basic-offset-8'))
  const oc = await box(page.getByTestId('grid-basic-offset-center'))
  const oe = await box(page.getByTestId('grid-basic-offset-end'))
  const colStep = (offsetGridBox.width + 8) / 12
  expectClose(o0.x, offsetGridBox.x)
  expectClose(o4.x, offsetGridBox.x + 4 * colStep)
  expectClose(o8.x, offsetGridBox.x + 8 * colStep)
  expectClose(o0.y, o4.y)
  expectClose(o4.y, o8.y)
  expectClose(oc.x, offsetGridBox.x + 3 * colStep)
  expect(oc.y).toBeGreaterThan(o0.y)
  expectClose(oe.x, offsetGridBox.x + 6 * colStep)
  expect(oe.y).toBeGreaterThan(oc.y)

  // 行间距 / 列间距预设与数值
  const gapMixed = page.getByTestId('grid-basic-gap')
  await expect(gapMixed).toHaveCSS('row-gap', '16px')
  await expect(gapMixed).toHaveCSS('column-gap', '8px')
  const gapNum = page.getByTestId('grid-basic-gap-num')
  await expect(gapNum).toHaveCSS('row-gap', '20px')
  await expect(gapNum).toHaveCSS('column-gap', '20px')
})

test('Grid：响应式列数、跨列、偏移与断点切换', async ({ page }) => {
  await page.goto('/demo/core/grid/features?theme=light')
  await expect(page.getByTestId('grid-features')).toBeVisible()

  const colsGrid = page.getByTestId('grid-features-cols')
  await expect(colsGrid).toHaveClass(/fit-grid--cols-1/)
  await expect(colsGrid).toHaveClass(/fit-grid--cols-sm-2/)
  await expect(colsGrid).toHaveClass(/fit-grid--cols-md-3/)
  await expect(colsGrid).toHaveClass(/fit-grid--cols-lg-4/)
  await expect(colsGrid).toHaveClass(/fit-grid--cols-xl-6/)
  const colsItems = colsGrid.locator(':scope > .fit-grid-item')
  await expect(colsItems).toHaveCount(6)

  const columnCount = (locator: typeof colsGrid) =>
    locator.evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length)

  // 1440（xl）→ 6 列（显式设置视口，兼容 desktop / mobile 项目）
  await page.setViewportSize({ width: 1440, height: 900 })
  await settle(page)
  await expect.poll(() => columnCount(colsGrid)).toBe(6)
  // 1300（xl）→ 6 列
  await page.setViewportSize({ width: 1300, height: 900 })
  await settle(page)
  await expect.poll(() => columnCount(colsGrid)).toBe(6)
  // 1100（lg）→ 4 列
  await page.setViewportSize({ width: 1100, height: 900 })
  await settle(page)
  await expect.poll(() => columnCount(colsGrid)).toBe(4)
  // 800（md）→ 3 列
  await page.setViewportSize({ width: 800, height: 900 })
  await settle(page)
  await expect.poll(() => columnCount(colsGrid)).toBe(3)
  // 700（sm）→ 2 列
  await page.setViewportSize({ width: 700, height: 900 })
  await settle(page)
  await expect.poll(() => columnCount(colsGrid)).toBe(2)
  // 500（base）→ 1 列
  await page.setViewportSize({ width: 500, height: 900 })
  await settle(page)
  await expect.poll(() => columnCount(colsGrid)).toBe(1)
  const baseBoxes = await Promise.all([0, 1, 2].map(async (i) => box(colsItems.nth(i))))
  expect(baseBoxes[1]!.y).toBeGreaterThan(baseBoxes[0]!.y)
  expect(baseBoxes[2]!.y).toBeGreaterThan(baseBoxes[1]!.y)

  // 响应式跨列：1440（lg → span 4，3 项同排）→ 800（md → span 6，2 项同排）→ 500（base → span 12，单列）
  const spanGrid = page.getByTestId('grid-features-span')
  const spanItems = spanGrid.locator(':scope > .fit-grid-item')
  await expect(spanItems).toHaveCount(3)
  await page.setViewportSize({ width: 1440, height: 900 })
  await settle(page)
  const spanGridBox = await box(spanGrid)
  const s0 = await box(spanItems.nth(0))
  const s1 = await box(spanItems.nth(1))
  const s2 = await box(spanItems.nth(2))
  expectClose(s0.y, s1.y)
  expectClose(s1.y, s2.y)
  expectClose(s0.width, (spanGridBox.width - 16) / 3)

  await page.setViewportSize({ width: 800, height: 900 })
  await settle(page)
  const spanGridBox800 = await box(spanGrid)
  const m0 = await box(spanItems.nth(0))
  const m1 = await box(spanItems.nth(1))
  const m2 = await box(spanItems.nth(2))
  expectClose(m0.y, m1.y)
  expect(m2.y).toBeGreaterThan(m0.y)
  expectClose(m0.width, (spanGridBox800.width - 8) / 2)

  await page.setViewportSize({ width: 500, height: 900 })
  await settle(page)
  const spanGridBox500 = await box(spanGrid)
  const b0 = await box(spanItems.nth(0))
  const b1 = await box(spanItems.nth(1))
  const b2 = await box(spanItems.nth(2))
  expect(b1.y).toBeGreaterThan(b0.y)
  expect(b2.y).toBeGreaterThan(b1.y)
  expectClose(b0.width, spanGridBox500.width)

  // 响应式偏移：1440（md 起 A 左半、B 右半同排，C 居中下一排）→ 500（全部单列，C 仍 offset 4）
  const offsetGrid = page.getByTestId('grid-features-offset')
  const offsetA = page.getByTestId('grid-features-offset-a')
  const offsetB = page.getByTestId('grid-features-offset-b')
  const offsetC = page.getByTestId('grid-features-offset-c')
  await page.setViewportSize({ width: 1440, height: 900 })
  await settle(page)
  const offsetGridBox1440 = await box(offsetGrid)
  const a1440 = await box(offsetA)
  const b1440 = await box(offsetB)
  const c1440 = await box(offsetC)
  const step1440 = (offsetGridBox1440.width + 8) / 12
  expectClose(a1440.y, b1440.y)
  expectClose(a1440.x, offsetGridBox1440.x)
  expectClose(b1440.x, offsetGridBox1440.x + 6 * step1440)
  expectClose(c1440.x, offsetGridBox1440.x + 4 * step1440)
  expect(c1440.y).toBeGreaterThan(a1440.y)

  await page.setViewportSize({ width: 500, height: 900 })
  await settle(page)
  const offsetGridBox500 = await box(offsetGrid)
  const a500 = await box(offsetA)
  const b500 = await box(offsetB)
  const c500 = await box(offsetC)
  const step500 = (offsetGridBox500.width + 8) / 12
  expect(b500.y).toBeGreaterThan(a500.y)
  expect(c500.y).toBeGreaterThan(b500.y)
  expectClose(a500.x, offsetGridBox500.x)
  expectClose(b500.x, offsetGridBox500.x)
  expectClose(c500.x, offsetGridBox500.x + 4 * step500)

  // 间距：预设 / 混合 / 数值
  await expect(page.getByTestId('grid-features-gap-sm')).toHaveCSS('row-gap', '8px')
  await expect(page.getByTestId('grid-features-gap-sm')).toHaveCSS('column-gap', '8px')
  await expect(page.getByTestId('grid-features-gap-lg')).toHaveCSS('row-gap', '16px')
  await expect(page.getByTestId('grid-features-gap-lg')).toHaveCSS('column-gap', '16px')
  await expect(page.getByTestId('grid-features-gap-mixed')).toHaveCSS('row-gap', '16px')
  await expect(page.getByTestId('grid-features-gap-mixed')).toHaveCSS('column-gap', '8px')
  await expect(page.getByTestId('grid-features-gap-num')).toHaveCSS('row-gap', '20px')
  await expect(page.getByTestId('grid-features-gap-num')).toHaveCSS('column-gap', '20px')
  await expect(page.getByTestId('grid-features-gap-num-mixed')).toHaveCSS('row-gap', '24px')
  await expect(page.getByTestId('grid-features-gap-num-mixed')).toHaveCSS('column-gap', '8px')
})

test('Grid：嵌套、条件渲染、列表与窄屏场景', async ({ page }) => {
  await page.goto('/demo/core/grid/states?theme=light')
  await expect(page.getByTestId('grid-states')).toBeVisible()

  // 嵌套栅格
  const nested = page.getByTestId('grid-states-nested')
  await expect(nested).toHaveCSS('column-gap', '12px')
  await expect(nested).toHaveCSS('row-gap', '12px')
  await expect(nested.locator(':scope > .fit-grid-item')).toHaveCount(2)
  const inner1 = page.getByTestId('grid-states-nested-inner-1')
  const inner2 = page.getByTestId('grid-states-nested-inner-2')
  await expect(inner1).toHaveCSS('column-gap', '8px')
  const innerItems = inner1.locator(':scope > .fit-grid-item')
  await expect(innerItems).toHaveCount(4)
  await expect(inner2.locator(':scope > .fit-grid-item')).toHaveCount(2)
  const in0 = await box(innerItems.nth(0))
  const in1 = await box(innerItems.nth(1))
  const in2 = await box(innerItems.nth(2))
  expectClose(in0.y, in1.y)
  expect(in2.y).toBeGreaterThan(in0.y)

  // 条件渲染
  const conditional = page.getByTestId('grid-states-conditional')
  const condItems = conditional.locator(':scope > .fit-grid-item')
  await expect(condItems).toHaveCount(3)
  await expect(page.getByTestId('grid-states-conditional-state')).toHaveText('显示中间项')
  const condBefore = await box(condItems.nth(0))
  await page.getByTestId('grid-states-toggle').click()
  await expect(page.getByTestId('grid-states-conditional-state')).toHaveText('隐藏中间项')
  await expect(condItems).toHaveCount(2)
  const condA = await box(page.getByTestId('grid-states-conditional-a'))
  const condC = await box(page.getByTestId('grid-states-conditional-c'))
  expectClose(condA.y, condC.y)
  expectClose(condA.width, condBefore.width)
  expectClose(condC.x - (condA.x + condA.width), 8)
  await page.getByTestId('grid-states-toggle').click()
  await expect(condItems).toHaveCount(3)
  await expect(page.getByTestId('grid-states-conditional-state')).toHaveText('显示中间项')

  // 列表渲染（v-for）
  const vfor = page.getByTestId('grid-states-vfor')
  const vforItems = vfor.locator(':scope > .fit-grid-item')
  await expect(vforItems).toHaveCount(8)
  const v0 = await box(vforItems.nth(0))
  const v3 = await box(vforItems.nth(3))
  const v4 = await box(vforItems.nth(4))
  expectClose(v0.y, v3.y)
  expect(v4.y).toBeGreaterThan(v0.y)

  // 窄屏响应式：1440 → 3 列；390 → 1 列
  const narrow = page.getByTestId('grid-states-narrow')
  const narrowItems = narrow.locator(':scope > .fit-grid-item')
  await expect(narrowItems).toHaveCount(6)
  const narrowColumns = () =>
    narrow.evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length)
  await page.setViewportSize({ width: 1440, height: 900 })
  await settle(page)
  await expect.poll(narrowColumns).toBe(3)
  const n0 = await box(narrowItems.nth(0))
  const n2 = await box(narrowItems.nth(2))
  const n3 = await box(narrowItems.nth(3))
  expectClose(n0.y, n2.y)
  expect(n3.y).toBeGreaterThan(n0.y)

  await page.setViewportSize({ width: 390, height: 844 })
  await settle(page)
  await expect.poll(narrowColumns).toBe(1)
  const m0 = await box(narrowItems.nth(0))
  const m1 = await box(narrowItems.nth(1))
  expect(m1.y).toBeGreaterThan(m0.y)
  const narrowBox = await box(narrow)
  expectClose(m0.width, narrowBox.width)

  // 边界场景：空栅格 / 单子项 / 长内容不溢出
  const empty = page.getByTestId('grid-states-empty')
  await expect(empty.locator(':scope > *')).toHaveCount(0)
  const single = page.getByTestId('grid-states-single')
  await expect(single.locator(':scope > .fit-grid-item')).toHaveCount(1)
  const long = page.getByTestId('grid-states-long')
  const longBox = await box(long)
  const longItem = long.locator(':scope > .fit-grid-item').nth(0)
  const longItemBox = await box(longItem)
  expect(longItemBox.width).toBeLessThanOrEqual(longBox.width + 1)
  const longCell = longItem.locator('.grid-states__cell--long')
  const longCellBox = await box(longCell)
  expect(longCellBox.width).toBeLessThanOrEqual(longItemBox.width + 1)
  const longOverflow = await longCell.evaluate((el) => el.scrollWidth - el.clientWidth)
  expect(longOverflow).toBeLessThanOrEqual(1)
  expect(longCellBox.height).toBeGreaterThan(58)
})

test('Grid：暗色主题真实配色切换', async ({ page }) => {
  await page.goto('/demo/core/grid/basic?theme=dark')
  await expect(page.locator('.fit-config-provider')).toHaveAttribute('data-fit-theme', 'dark')
  const darkColor = await page
    .getByTestId('grid-basic')
    .evaluate((el) => getComputedStyle(el).color)
  expect(darkColor).toBe('rgb(232, 239, 238)')
  const darkCellBg = await page
    .getByTestId('grid-basic-item')
    .first()
    .locator('.grid-basic__cell')
    .evaluate((el) => getComputedStyle(el).backgroundColor)
  expect(darkCellBg).toBe('rgb(25, 30, 33)')

  await page.goto('/demo/core/grid/basic?theme=light')
  await expect(page.locator('.fit-config-provider')).toHaveAttribute('data-fit-theme', 'light')
  const lightColor = await page
    .getByTestId('grid-basic')
    .evaluate((el) => getComputedStyle(el).color)
  expect(lightColor).toBe('rgb(24, 35, 34)')
  expect(darkColor).not.toBe(lightColor)
  const lightCellBg = await page
    .getByTestId('grid-basic-item')
    .first()
    .locator('.grid-basic__cell')
    .evaluate((el) => getComputedStyle(el).backgroundColor)
  expect(lightCellBg).toBe('rgb(255, 255, 255)')
  expect(darkCellBg).not.toBe(lightCellBg)
})

test('Grid：视口内布局与移动端无横向溢出', async ({ page }) => {
  await page.goto('/demo/core/grid/states?theme=light')
  const states = page.getByTestId('grid-states')
  await expect(states).toBeVisible()
  const viewport = page.viewportSize()!
  const statesBox = await box(states)
  expect(statesBox.x).toBeGreaterThanOrEqual(0)
  expect(statesBox.x + statesBox.width).toBeLessThanOrEqual(viewport.width + 1)

  const toggle = page.getByTestId('grid-states-toggle')
  const toggleBox = await box(toggle)
  expect(toggleBox.height).toBeGreaterThanOrEqual(24)

  await page.goto('/demo/core/grid/features?theme=light')
  const features = page.getByTestId('grid-features')
  await expect(features).toBeVisible()
  const featuresBox = await box(features)
  expect(featuresBox.x + featuresBox.width).toBeLessThanOrEqual(viewport.width + 1)

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(1)
})
