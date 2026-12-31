import { expect, test } from '../../../internal/testing/src/playwright/index'

// B05 FitSpace e2e：打 playground 独立演示页（/demo/core/space/<示例>）。
// 覆盖水平/垂直间距、尺寸映射、换行、对齐、分隔符、嵌套、响应式、条件渲染、明暗主题与移动端适配。

test('Space：基础水平/垂直间距与尺寸类', async ({ page }) => {
  await page.goto('/demo/core/space/basic?theme=light')
  const example = page.getByTestId('space-basic-example')
  await expect(example).toBeVisible()

  const horizontal = page.getByTestId('space-basic')
  await expect(horizontal).toHaveClass(/fit-space--horizontal/)
  await expect(horizontal).toHaveClass(/fit-space--md/)
  await expect(horizontal).toHaveClass(/fit-space--align-center/)
  await expect(horizontal).toHaveClass(/fit-space--justify-start/)
  await expect(horizontal).toHaveCSS('column-gap', '12px')
  await expect(horizontal).toHaveCSS('align-items', 'center')

  const buttons = horizontal.locator('.fit-space__item > button')
  await expect(buttons).toHaveCount(3)
  await expect(buttons.nth(0)).toHaveText('按钮一')
  await expect(buttons.nth(1)).toHaveText('按钮二')
  await expect(buttons.nth(2)).toHaveText('按钮三')
  const first = await buttons.nth(0).boundingBox()
  const second = await buttons.nth(1).boundingBox()
  expect(first).not.toBeNull()
  expect(second).not.toBeNull()
  expect(second!.x - (first!.x + first!.width)).toBeCloseTo(12, 0)

  const vertical = page.getByTestId('space-basic-vertical')
  await expect(vertical).toHaveClass(/fit-space--vertical/)
  await expect(vertical).toHaveClass(/fit-space--sm/)
  await expect(vertical).toHaveClass(/fit-space--align-stretch/)
  await expect(vertical).toHaveCSS('row-gap', '8px')
  const vButtons = vertical.locator('.fit-space__item > button')
  await expect(vButtons).toHaveCount(3)
  const vFirst = await vButtons.nth(0).boundingBox()
  const vSecond = await vButtons.nth(1).boundingBox()
  expect(vFirst).not.toBeNull()
  expect(vSecond).not.toBeNull()
  expect(vSecond!.y - (vFirst!.y + vFirst!.height)).toBeCloseTo(8, 0)
})

test('Space：尺寸映射、换行、对齐、主轴对齐与分隔符', async ({ page }) => {
  await page.goto('/demo/core/space/features?theme=light')
  await expect(page.getByTestId('space-features')).toBeVisible()

  // 尺寸映射：sm/md/lg 与数值
  await expect(page.getByTestId('space-features-size-sm')).toHaveCSS('column-gap', '8px')
  await expect(page.getByTestId('space-features-size-md')).toHaveCSS('column-gap', '12px')
  await expect(page.getByTestId('space-features-size-lg')).toHaveCSS('column-gap', '16px')
  await expect(page.getByTestId('space-features-size-num')).toHaveCSS('column-gap', '24px')

  // 换行
  const wrap = page.getByTestId('space-features-wrap')
  await expect(wrap).toHaveClass(/is-wrap/)
  await expect(wrap).toHaveCSS('flex-wrap', 'wrap')
  const wrapTags = wrap.locator('.fit-space__item > .fit-tag')
  await expect(wrapTags).toHaveCount(6)
  const wrapFirst = await wrapTags.nth(0).boundingBox()
  const wrapLast = await wrapTags.nth(5).boundingBox()
  expect(wrapFirst).not.toBeNull()
  expect(wrapLast).not.toBeNull()
  expect(wrapLast!.y).toBeGreaterThan(wrapFirst!.y)

  // 交叉轴对齐（flex-start/flex-end 的计算值：Chromium 序列化为 flow-start/flow-end，
  // Firefox/WebKit 返回 flex-start/flex-end；两者是等价 CSS Box Alignment 值，按引擎接受）
  const flexStart = /^(flow-start|flex-start)$/
  const flexEnd = /^(flow-end|flex-end)$/
  const alignExpectations = [
    ['start', flexStart],
    ['center', 'center'],
    ['end', flexEnd],
    ['baseline', 'baseline'],
    ['stretch', 'stretch'],
  ] as const
  for (const [value, css] of alignExpectations) {
    await expect(page.getByTestId(`space-features-align-${value}`)).toHaveCSS('align-items', css)
  }
  const centerBoxes = page
    .getByTestId('space-features-align-center')
    .locator('.fit-space__item > *')
  const c0 = await centerBoxes.nth(0).boundingBox()
  const c1 = await centerBoxes.nth(1).boundingBox()
  expect(c0).not.toBeNull()
  expect(c1).not.toBeNull()
  expect(c0!.y + c0!.height / 2).toBeCloseTo(c1!.y + c1!.height / 2, 0)

  // 主轴对齐 + block
  const justifyExpectations = [
    ['start', flexStart],
    ['center', 'center'],
    ['end', flexEnd],
    ['between', 'space-between'],
    ['around', 'space-around'],
    ['evenly', 'space-evenly'],
  ] as const
  for (const [value, css] of justifyExpectations) {
    const space = page.getByTestId(`space-features-justify-${value}`)
    await expect(space).toHaveClass(/is-block/)
    await expect(space).toHaveCSS('justify-content', css)
  }
  const betweenBox = await page.getByTestId('space-features-justify-between').boundingBox()
  expect(betweenBox).not.toBeNull()
  expect(betweenBox!.width).toBeGreaterThan(200)

  // 分隔符
  const split = page.getByTestId('space-features-split')
  const splitTags = split.locator('.fit-space__item > .fit-tag')
  await expect(splitTags).toHaveCount(3)
  const seps = split.locator('.fit-space__split')
  await expect(seps).toHaveCount(2)
  await expect(seps.nth(0)).toHaveText('/')
  await expect(seps.nth(0)).toHaveAttribute('aria-hidden', 'true')
  await expect(seps.nth(0)).toHaveCSS('color', 'rgb(82, 101, 99)')
  const tag0 = await splitTags.nth(0).boundingBox()
  const sep0 = await seps.nth(0).boundingBox()
  const tag1 = await splitTags.nth(1).boundingBox()
  expect(tag0).not.toBeNull()
  expect(sep0).not.toBeNull()
  expect(tag1).not.toBeNull()
  expect(sep0!.x - (tag0!.x + tag0!.width)).toBeCloseTo(8, 0)
  expect(tag1!.x - (sep0!.x + sep0!.width)).toBeCloseTo(8, 0)

  const verticalSplit = page.getByTestId('space-features-split-vertical')
  await expect(verticalSplit).toHaveCSS('row-gap', '8px')
  await expect(verticalSplit.locator('.fit-space__split')).toHaveCount(2)
  await expect(verticalSplit.locator('.fit-space__split').nth(0)).toHaveText('·')

  const splitSlot = page.getByTestId('space-features-split-slot')
  await expect(splitSlot.locator('.fit-space__split')).toHaveCount(2)
  await expect(splitSlot.locator('.fit-space__split .space-features__custom-split')).toHaveCount(2)
  await expect(splitSlot.locator('.fit-space__split').nth(0)).toHaveText('/')
})

test('Space：嵌套、响应式、条件渲染与边界场景', async ({ page }) => {
  await page.goto('/demo/core/space/states?theme=light')
  await expect(page.getByTestId('space-states')).toBeVisible()

  // 嵌套
  const nested = page.getByTestId('space-states-nested')
  await expect(nested).toHaveClass(/fit-space--vertical/)
  await expect(nested).toHaveCSS('row-gap', '12px')
  const rows = nested.locator(':scope > .fit-space__item > .fit-space')
  await expect(rows).toHaveCount(3)
  await expect(rows.nth(0)).toHaveClass(/fit-space--horizontal/)
  await expect(rows.nth(0).locator('.fit-space__item > .fit-tag')).toHaveCount(3)

  // 响应式换行
  const responsive = page.getByTestId('space-states-responsive')
  await expect(responsive).toHaveClass(/is-wrap/)
  const responsiveTags = responsive.locator('.fit-space__item > .fit-tag')
  await expect(responsiveTags).toHaveCount(6)
  const rFirst = await responsiveTags.nth(0).boundingBox()
  const rLast = await responsiveTags.nth(5).boundingBox()
  expect(rFirst).not.toBeNull()
  expect(rLast).not.toBeNull()
  expect(rLast!.y).toBeGreaterThan(rFirst!.y)
  const responsiveBox = await responsive.boundingBox()
  expect(responsiveBox).not.toBeNull()
  expect(responsiveBox!.width).toBeLessThanOrEqual(320)

  // 条件渲染与分隔符隐藏
  const conditional = page.getByTestId('space-states-conditional')
  const condItems = conditional.locator('.fit-space__item')
  const condSplits = conditional.locator('.fit-space__split')
  const condTags = conditional.locator('.fit-space__item > .fit-tag')
  await expect(condItems).toHaveCount(3)
  await expect(condSplits).toHaveCount(2)
  await expect(condTags).toHaveCount(3)
  await expect(page.getByTestId('space-states-conditional-state')).toHaveText('显示中间项')
  await expect(condSplits.nth(0)).toBeVisible()

  await page.getByTestId('space-states-toggle').click()
  await expect(page.getByTestId('space-states-conditional-state')).toHaveText('隐藏中间项')
  await expect(condItems.nth(1)).toHaveText('')
  expect(await condItems.nth(1).evaluate((el) => el.matches(':empty'))).toBe(true)
  await expect(condSplits.nth(0)).toBeHidden()
  await expect(condSplits.nth(1)).toBeHidden()
  const visibleTags = conditional.locator('.fit-space__item:not(:empty) > .fit-tag')
  await expect(visibleTags).toHaveCount(2)
  const aBox = await visibleTags.nth(0).boundingBox()
  const cBox = await visibleTags.nth(1).boundingBox()
  expect(aBox).not.toBeNull()
  expect(cBox).not.toBeNull()
  expect(cBox!.x - (aBox!.x + aBox!.width)).toBeCloseTo(8, 0)

  await page.getByTestId('space-states-toggle').click()
  await expect(page.getByTestId('space-states-conditional-state')).toHaveText('显示中间项')
  await expect(condItems.nth(1)).toHaveText('乙')
  await expect(condSplits.nth(0)).toBeVisible()
  await expect(condSplits.nth(1)).toBeVisible()

  // 边界场景
  const empty = page.getByTestId('space-states-empty')
  await expect(empty.locator('.fit-space__item')).toHaveCount(0)
  await expect(empty.locator('.fit-space__split')).toHaveCount(0)

  const single = page.getByTestId('space-states-single')
  await expect(single.locator('.fit-space__item')).toHaveCount(1)
  await expect(single.locator('.fit-space__split')).toHaveCount(0)

  const text = page.getByTestId('space-states-text')
  const textItems = text.locator('.fit-space__item')
  await expect(textItems).toHaveCount(3)
  await expect(textItems.nth(0)).toHaveText('文本一')
  await expect(textItems.nth(1)).toHaveText('徽标')
  await expect(textItems.nth(2)).toHaveText('文本二')
  await expect(text.locator('.fit-space__split')).toHaveCount(2)
  await expect(text.locator('.fit-space__split').nth(0)).toHaveText('·')

  const splitSlot = page.getByTestId('space-states-split-slot')
  await expect(splitSlot.locator('.fit-space__split')).toHaveCount(2)
  await expect(splitSlot.locator('.fit-space__split .space-states__custom-split')).toHaveCount(2)
})

test('Space：暗色主题真实配色切换', async ({ page }) => {
  await page.goto('/demo/core/space/basic?theme=dark')
  await expect(page.locator('.fit-config-provider')).toHaveAttribute('data-fit-theme', 'dark')
  const darkColor = await page
    .getByTestId('space-basic')
    .evaluate((el) => getComputedStyle(el).color)
  expect(darkColor).toBe('rgb(232, 239, 238)')

  await page.goto('/demo/core/space/basic?theme=light')
  await expect(page.locator('.fit-config-provider')).toHaveAttribute('data-fit-theme', 'light')
  const lightColor = await page
    .getByTestId('space-basic')
    .evaluate((el) => getComputedStyle(el).color)
  expect(lightColor).toBe('rgb(24, 35, 34)')
  expect(darkColor).not.toBe(lightColor)

  await page.goto('/demo/core/space/features?theme=dark')
  const darkSplit = page.getByTestId('space-features-split').locator('.fit-space__split').nth(0)
  await expect(darkSplit).toHaveCSS('color', 'rgb(161, 177, 175)')
  await page.goto('/demo/core/space/features?theme=light')
  const lightSplit = page.getByTestId('space-features-split').locator('.fit-space__split').nth(0)
  await expect(lightSplit).toHaveCSS('color', 'rgb(82, 101, 99)')
})

test('Space：视口内布局与移动端无横向溢出', async ({ page }) => {
  await page.goto('/demo/core/space/states?theme=light')
  const states = page.getByTestId('space-states')
  await expect(states).toBeVisible()
  const viewport = page.viewportSize()!
  const box = await states.boundingBox()
  expect(box).not.toBeNull()
  expect(box!.x).toBeGreaterThanOrEqual(0)
  expect(box!.x + box!.width).toBeLessThanOrEqual(viewport.width)

  const responsive = page.getByTestId('space-states-responsive')
  const responsiveBox = await responsive.boundingBox()
  expect(responsiveBox).not.toBeNull()
  expect(responsiveBox!.x + responsiveBox!.width).toBeLessThanOrEqual(viewport.width)

  const toggle = page.getByTestId('space-states-toggle')
  const toggleBox = await toggle.boundingBox()
  expect(toggleBox).not.toBeNull()
  expect(toggleBox!.height).toBeGreaterThanOrEqual(24)

  await page.goto('/demo/core/space/features?theme=light')
  const features = page.getByTestId('space-features')
  await expect(features).toBeVisible()
  const featuresBox = await features.boundingBox()
  expect(featuresBox).not.toBeNull()
  expect(featuresBox!.x + featuresBox!.width).toBeLessThanOrEqual(viewport.width)

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(1)
})
