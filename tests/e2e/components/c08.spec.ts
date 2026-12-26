import { expect, test } from '../../../internal/testing/src/playwright/index'

// C08 反馈类组件 e2e：打 playground 独立演示页（/demo/core/<组件>/<示例>）。
// 覆盖 Alert 关闭/图标插槽、消息入队/自动关闭/常驻/grouping/句柄/closeAll、
// 通知四象限堆叠/onClick/自动关闭，以及暗色宿主主题继承（teleportProps）。

test('Alert：关闭自隐藏与 close 计数、四类型矩阵', async ({ page }) => {
  await page.goto('/demo/core/alert/basic?theme=light')
  const main = page.getByTestId('alert-main')
  await expect(main).toHaveAttribute('role', 'alert')
  for (const t of ['success', 'warning', 'danger', 'info']) {
    await expect(page.getByTestId(`alert-type-${t}`)).toBeVisible()
  }
  await expect(page.getByTestId('alert-close-count')).toHaveText('关闭次数：0')
  await main.locator('.fit-alert__close').click()
  await expect(main).toHaveCount(0)
  await expect(page.getByTestId('alert-close-count')).toHaveText('关闭次数：1')
})

test('Alert：自定义图标对象与插槽覆盖', async ({ page }) => {
  await page.goto('/demo/core/alert/custom?theme=light')
  const custom = page.getByTestId('alert-custom-icon')
  await expect(custom.locator('.fit-alert__icon svg')).toBeVisible()
  const slots = page.getByTestId('alert-custom-slots')
  await expect(slots.locator('.fit-alert__title')).toContainText('插槽标题')
  await expect(slots.locator('.fit-alert__description')).toContainText('富文本')
})

test('Message：入队渲染到 body 宿主、四类型与 closeAll', async ({ page }) => {
  await page.goto('/demo/core/message/basic?theme=light')
  const host = page.locator('.fit-message-host')
  await page.getByTestId('msg-open').click()
  await expect(host.locator('.fit-message')).toHaveCount(1)
  await expect(host.locator('.fit-message')).toContainText('这是一条普通消息')
  // 宿主 Teleport 到 body，z-index 由 overlay 分配（≥2001）
  const zIndex = await host.evaluate((el) => Number((el as HTMLElement).style.zIndex))
  expect(zIndex).toBeGreaterThanOrEqual(2001)
  // 先清空首条（默认 info，避免与 msg-info 类型断言叠加）；
  // 逐类型点击后立即断言：默认 duration=3000，慢浏览器下批量断言会先触发自动关闭
  await page.getByTestId('msg-close-all').click()
  await expect(host.locator('.fit-message')).toHaveCount(0)
  for (const t of ['success', 'warning', 'info', 'danger']) {
    await page.getByTestId(`msg-${t}`).click()
    await expect(host.locator(`.fit-message--${t}`)).toHaveCount(1)
  }
  await page.getByTestId('msg-close-all').click()
  await expect(host.locator('.fit-message')).toHaveCount(0)
})

test('Message：自动关闭 / 常驻 / grouping 计数 / 句柄关闭', async ({ page }) => {
  await page.goto('/demo/core/message/options?theme=light')
  const host = page.locator('.fit-message-host')

  // duration=800 到时自动关闭
  await page.getByTestId('msg-short').click()
  await expect(host.locator('.fit-message')).toHaveCount(1)
  await expect(host.locator('.fit-message')).toHaveCount(0, { timeout: 3000 })

  // duration=0 常驻且默认带关闭按钮；手动关闭移除
  await page.getByTestId('msg-persistent').click()
  const persistent = host.locator('.fit-message')
  await expect(persistent).toHaveCount(1)
  await page.waitForTimeout(1200)
  await expect(persistent).toHaveCount(1)
  await persistent.locator('.fit-message__close').click()
  await expect(persistent).toHaveCount(0)

  // grouping：同内容合并计数递增，不新增条目
  await page.getByTestId('msg-grouping').click()
  await page.getByTestId('msg-grouping').click()
  await page.getByTestId('msg-grouping').click()
  await expect(host.locator('.fit-message')).toHaveCount(1)
  await expect(host.locator('.fit-message__count')).toHaveText('3')

  // 句柄：打开常驻消息后由句柄关闭
  await page.getByTestId('msg-handle-open').click()
  await expect(host.locator('.fit-message').filter({ hasText: '由句柄控制的消息' })).toHaveCount(1)
  await page.getByTestId('msg-handle-close').click()
  await expect(host.locator('.fit-message').filter({ hasText: '由句柄控制的消息' })).toHaveCount(0)

  await page.getByTestId('msg-options-close-all').click()
  await expect(host.locator('.fit-message')).toHaveCount(0)
})

test('Message：暗色宿主继承 Provider 主题（teleportProps）', async ({ page }) => {
  await page.goto('/demo/core/message/basic?theme=dark')
  await page.getByTestId('msg-open').click()
  const host = page.locator('.fit-message-host')
  await expect(host).toHaveAttribute('data-fit-theme', 'dark')
  await expect(host.locator('.fit-message')).toBeVisible()
})

test('Notification：标题正文入队右上象限、onClick 与关闭按钮互斥', async ({ page }) => {
  await page.goto('/demo/core/notification/basic?theme=light')
  const corner = page.locator('.fit-notification-host__corner--top-right')
  await page.getByTestId('notify-open').click()
  await expect(corner.locator('.fit-notification')).toHaveCount(1)
  await expect(corner.locator('.fit-notification__title')).toHaveText('通知标题')
  await expect(corner.locator('.fit-notification__content')).toContainText('这是一条通知正文')

  // onClick：点击条目计数；点击关闭按钮不触发 onClick 且移除条目
  await page.getByTestId('notify-click').click()
  const clickable = corner.locator('.fit-notification').filter({ hasText: '点击本条通知' })
  await expect(clickable).toHaveCount(1)
  await expect(page.getByTestId('notify-click-count')).toHaveText('通知点击次数：0')
  await clickable.click()
  await expect(page.getByTestId('notify-click-count')).toHaveText('通知点击次数：1')
  await clickable.locator('.fit-notification__close').click()
  await expect(clickable).toHaveCount(0)
  await expect(page.getByTestId('notify-click-count')).toHaveText('通知点击次数：1')

  await page.getByTestId('notify-close-all').click()
  await expect(page.locator('.fit-notification')).toHaveCount(0)
})

test('Notification：默认 4500ms 自动关闭', async ({ page }) => {
  await page.goto('/demo/core/notification/basic?theme=light')
  await page.getByTestId('notify-success').click()
  const item = page.locator('.fit-notification')
  await expect(item).toHaveCount(1)
  await expect(item).toHaveCount(0, { timeout: 6000 })
})

test('Notification：四象限独立堆叠与 closeAll', async ({ page }) => {
  await page.goto('/demo/core/notification/position?theme=light')
  for (const position of ['top-right', 'top-left', 'bottom-right', 'bottom-left']) {
    await page.getByTestId(`notify-${position}`).click()
    await expect(
      page.locator(`.fit-notification-host__corner--${position} .fit-notification`),
    ).toHaveCount(1)
  }
  // 同象限第二条独立堆叠
  await page.getByTestId('notify-top-right').click()
  await expect(
    page.locator('.fit-notification-host__corner--top-right .fit-notification'),
  ).toHaveCount(2)
  await page.getByTestId('notify-pos-close-all').click()
  await expect(page.locator('.fit-notification')).toHaveCount(0)
})

test('Notification：暗色宿主继承 Provider 主题（teleportProps）', async ({ page }) => {
  await page.goto('/demo/core/notification/basic?theme=dark')
  await page.getByTestId('notify-open').click()
  const host = page.locator('.fit-notification-host')
  await expect(host).toHaveAttribute('data-fit-theme', 'dark')
  await expect(host.locator('.fit-notification')).toBeVisible()
})

// 画廊侧静态展示态（baseURL 覆盖为 component-gallery 宿主）。
test.describe('画廊 C08 分片', () => {
  test.use({ baseURL: 'http://localhost:' + (process.env.FIT_GALLERY_TEST_PORT ?? 5310) })

  test('Alert 矩阵与 Message/Notification 静态展示、暗色切换', async ({ page }) => {
    await page.goto('/?theme=light')
    const section = page.getByTestId('gallery-c08')
    await expect(section).toBeVisible()
    await expect(section.locator('.fit-alert')).toHaveCount(10)
    await expect(page.getByTestId('gallery-alert-success')).toHaveAttribute('role', 'alert')
    await expect(section.locator('.fit-message')).toHaveCount(12)
    await expect(page.getByTestId('gallery-message-info')).toContainText('info 消息')
    await expect(section.locator('.fit-notification')).toHaveCount(8)
    await expect(page.getByTestId('gallery-notification-danger')).toContainText('danger 通知')
    // 主题切换传导到分片内组件（data-fit-theme 由画廊外壳驱动）
    await page.getByTestId('gallery-theme-toggle').click()
    await expect(page.locator('.fit-gallery')).toHaveAttribute('data-fit-theme', 'dark')
    await expect(page.getByTestId('gallery-alert-info')).toBeVisible()
  })
})
