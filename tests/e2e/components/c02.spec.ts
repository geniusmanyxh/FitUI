import { expect, test } from '../../../internal/testing/src/playwright/index'

// C02 展示组件（Tag/Badge/Avatar/Progress）画廊侧交互验收。
// baseURL 覆盖为 component-gallery 宿主（ADR-003 第 4/5 节）。
test.use({ baseURL: 'http://localhost:' + (process.env.FIT_GALLERY_TEST_PORT ?? 5310) })

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'FitUI 组件画廊' })).toBeVisible()
})

test('Tag 关闭：close 事件移除标签，disabled 吞掉关闭', async ({ page }) => {
  const tags = page.getByTestId('gallery-c02-tag')
  await expect(tags).toHaveCount(3)

  // 关闭按钮具备可访问名称且键盘可达（原生 button）
  await tags.first().getByRole('button', { name: '关闭标签' }).click()
  await expect(tags).toHaveCount(2)
  await expect(tags.first()).toHaveText('标签二')

  const disabledClose = page
    .getByTestId('gallery-c02-tag-disabled')
    .getByRole('button', { name: '关闭标签' })
  await expect(disabledClose).toBeDisabled()
  // force 绕过可操作性检查：原生 disabled 仍吞掉真实点击
  await disabledClose.click({ force: true })
  await expect(page.getByTestId('gallery-c02-tag-disabled')).toBeVisible()
  await expect(tags).toHaveCount(2)
})

test('Tag 根节点 click 事件计数', async ({ page }) => {
  const target = page.getByTestId('gallery-c02-tag-click')
  await expect(target).toHaveText('点击次数：0')
  await target.click()
  await expect(target).toHaveText('点击次数：1')
  await target.click()
  await expect(target).toHaveText('点击次数：2')
})

test('Tag 尺寸档位高度', async ({ page }) => {
  for (const [s, h] of [
    ['sm', 28],
    ['md', 36],
    ['lg', 44],
  ] as const) {
    expect((await page.getByTestId(`gallery-c02-tag-size-${s}`).boundingBox())?.height).toBe(h)
  }
})

test('Badge 数值溢出：max 生效（99+ / 10+）', async ({ page }) => {
  const badge = page.getByTestId('gallery-c02-badge').locator('.fit-badge__content')
  const capped = page.getByTestId('gallery-c02-badge-max').locator('.fit-badge__content')
  await expect(badge).toHaveText('10')
  await expect(capped).toHaveText('10')

  await page.getByTestId('gallery-c02-badge-add').click()
  await expect(badge).toHaveText('99+')
  await expect(capped).toHaveText('10+')
})

test('Badge 小红点为装饰语义', async ({ page }) => {
  const dot = page.getByTestId('gallery-c02-badge-dot').locator('.fit-badge__content')
  await expect(dot).toHaveClass(/is-dot/)
  await expect(dot).toHaveAttribute('aria-hidden', 'true')
  await expect(dot).toHaveText('')
})

test('Avatar 加载失败回退链：文字 / 图标', async ({ page }) => {
  // 成功图（data URI）正常渲染 img 与 alt
  const img = page.getByTestId('gallery-c02-avatar-img')
  await expect(img.locator('img')).toBeVisible()
  await expect(img.locator('img')).toHaveAttribute('alt', '大号用户头像')

  // 404 → 文字回退：img 消失、文字可见
  const textFallback = page.getByTestId('gallery-c02-avatar-fallback')
  await expect(textFallback.locator('img')).toHaveCount(0)
  await expect(textFallback).toHaveText('回退')

  // 404 → 图标回退：img 消失、图标 svg 可见
  const iconFallback = page.getByTestId('gallery-c02-avatar-icon-fallback')
  await expect(iconFallback.locator('img')).toHaveCount(0)
  await expect(iconFallback.locator('.fit-avatar__icon svg')).toBeVisible()
})

test('Progress 更新与 0-100 clamp', async ({ page }) => {
  const progress = page.getByTestId('gallery-c02-progress')
  await expect(progress).toHaveAttribute('aria-valuemin', '0')
  await expect(progress).toHaveAttribute('aria-valuemax', '100')
  await expect(progress).toHaveAttribute('aria-valuenow', '40')
  await expect(progress.locator('.fit-progress__text')).toHaveText('40%')

  const add = page.getByTestId('gallery-c02-progress-add')
  const sub = page.getByTestId('gallery-c02-progress-sub')

  await add.click()
  await expect(progress).toHaveAttribute('aria-valuenow', '50')
  await expect(progress.locator('.fit-progress__text')).toHaveText('50%')

  // 上界 clamp：加到 100 后继续加保持 100
  for (let i = 0; i < 6; i++) await add.click()
  await expect(progress).toHaveAttribute('aria-valuenow', '100')
  await expect(progress.locator('.fit-progress__text')).toHaveText('100%')

  // 下界 clamp：减到 0 后继续减保持 0
  for (let i = 0; i < 11; i++) await sub.click()
  await expect(progress).toHaveAttribute('aria-valuenow', '0')
  await expect(progress.locator('.fit-progress__text')).toHaveText('0%')
})
