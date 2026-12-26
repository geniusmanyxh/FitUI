import { expect, test } from '../../../internal/testing/src/playwright/index'

// C03 画廊侧 spec：baseURL 覆盖为 component-gallery 宿主（ADR-003 第 4/5 节）。
test.use({ baseURL: 'http://localhost:' + (process.env.FIT_GALLERY_TEST_PORT ?? 5310) })

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.getByTestId('c03-sections')).toBeVisible()
})

test('Card 点击计数与完整插槽结构', async ({ page }) => {
  const card = page.getByTestId('c03-card-hoverable')
  await expect(card).toContainText('点击次数：0')
  await card.click()
  await expect(card).toContainText('点击次数：1')
  await card.click()
  await expect(card).toContainText('点击次数：2')

  const slots = page.getByTestId('c03-card-slots')
  await expect(slots.locator('.fit-card__cover')).toBeVisible()
  await expect(slots.locator('header.fit-card__header')).toContainText('插槽标题')
  await expect(slots.locator('footer.fit-card__footer')).toBeVisible()
  await page.getByTestId('c03-card-extra').click()
})

test('Card 阴影修饰类与 hoverable 状态类', async ({ page }) => {
  await expect(page.getByTestId('c03-card-always')).toHaveClass(/fit-card--always/)
  await expect(page.getByTestId('c03-card-hover')).toHaveClass(/fit-card--hover/)
  await expect(page.getByTestId('c03-card-never')).toHaveClass(/fit-card--never/)
  await expect(page.getByTestId('c03-card-hoverable')).toHaveClass(/is-hoverable/)
})

test('Skeleton 切换：aria-busy / aria-live 与内容让位', async ({ page }) => {
  const target = page.getByTestId('c03-skeleton-target')
  await expect(target).toHaveAttribute('aria-busy', 'true')
  await expect(target).toHaveClass(/fit-skeleton--animated/)
  await expect(target.locator('.fit-skeleton__paragraph-item')).toHaveCount(3)

  await page.getByTestId('c03-skeleton-toggle').click()
  await expect(target).not.toHaveAttribute('aria-busy', 'true')
  await expect(target).toHaveAttribute('aria-live', 'polite')
  await expect(target).toContainText('实际内容')
  await expect(target.locator('.fit-skeleton__paragraph-item')).toHaveCount(0)

  await page.getByTestId('c03-skeleton-toggle').click()
  await expect(target).toHaveAttribute('aria-busy', 'true')
  await expect(target.locator('.fit-skeleton__paragraph-item')).toHaveCount(3)
})

test('Skeleton image 形态与头像占位', async ({ page }) => {
  const image = page.getByTestId('c03-skeleton-image')
  await expect(image).toHaveClass(/fit-skeleton--image/)
  await expect(image.locator('.fit-skeleton__avatar')).toBeVisible()
  await expect(image.locator('.fit-skeleton__image-content')).toBeVisible()
})

test('SkeletonItem 变体修饰类与数字尺寸', async ({ page }) => {
  const sized = page.getByTestId('c03-item-sized')
  // Firefox 亚像素舍入会产出 120.0001 之类的值，尺寸断言容忍 ±0.005px（精度 2）。
  const box = await sized.boundingBox()
  expect(box?.width).toBeCloseTo(120, 2)
  expect(box?.height).toBeCloseTo(40, 2)
  await expect(page.getByTestId('c03-item-circle')).toHaveClass(/fit-skeleton-item--circle/)
  await expect(page.getByTestId('c03-item-button')).toHaveClass(/fit-skeleton-item--button/)
  const circle = await page.getByTestId('c03-item-circle').boundingBox()
  expect(circle?.width).toBeCloseTo(40, 2)
  expect(circle?.height).toBeCloseTo(40, 2)
})

// MAJOR-1 回归：脱离 FitSkeleton 独立使用的 SkeletonItem 必须真实可见（底色非透明）。
test('SkeletonItem 独立使用底色可见（明暗两套）', async ({ page }) => {
  for (const theme of ['light', 'dark'] as const) {
    await page.goto(`/?theme=${theme}`)
    for (const variant of ['text', 'h1', 'button', 'circle', 'rect'] as const) {
      const item = page.getByTestId(`c03-item-${variant}`)
      const style = await item.evaluate((el) => {
        const cs = getComputedStyle(el)
        return { background: cs.backgroundColor, radius: cs.borderTopLeftRadius }
      })
      expect(style.background, `${theme} / ${variant} 底色`).not.toBe('rgba(0, 0, 0, 0)')
      expect(style.background, `${theme} / ${variant} 底色`).not.toBe('transparent')
      expect(Number.parseFloat(style.radius), `${theme} / ${variant} 圆角`).toBeGreaterThan(0)
    }
  }
})

test('Result 四状态图标与自定义 icon/操作/内容插槽', async ({ page }) => {
  for (const status of ['success', 'warning', 'danger', 'info'] as const) {
    const result = page.getByTestId(`c03-result-${status}`)
    await expect(result).toHaveClass(new RegExp(`fit-result--${status}`))
    const svg = result.locator('.fit-result__icon svg.fit-icon')
    await expect(svg).toHaveAttribute('aria-hidden', 'true')
    expect(await svg.locator('path, circle').count()).toBeGreaterThan(0)
  }

  const custom = page.getByTestId('c03-result-custom')
  await expect(custom.locator('.fit-result__extra')).toBeVisible()
  await expect(custom.locator('.fit-result__content')).toContainText('E1024')
  await custom.locator('.fit-result__extra button').click()
})

test('Empty 默认插图 / 自定义尺寸 / 插槽替换', async ({ page }) => {
  const def = page.getByTestId('c03-empty-default')
  await expect(def.locator('.fit-empty__description p')).toHaveText('暂无数据')
  await expect(def.locator('svg.fit-empty__illustration')).toHaveAttribute('aria-hidden', 'true')

  const sized = page.getByTestId('c03-empty-custom-size')
  await expect(sized.locator('.fit-empty__description p')).toHaveText('没有找到相关内容')
  const imageBox = await sized.locator('.fit-empty__image').boundingBox()
  expect(imageBox?.width).toBeCloseTo(72, 2)
  expect(imageBox?.height).toBeCloseTo(72, 2)

  const slots = page.getByTestId('c03-empty-slots')
  await expect(slots.locator('svg.fit-empty__illustration')).toHaveCount(0)
  await expect(slots.locator('.fit-empty__description')).toContainText('换个关键词试试')
  await expect(slots.locator('.fit-empty__default button')).toBeVisible()
})
