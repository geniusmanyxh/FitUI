import type { Page } from '@playwright/test'
import { expect, test } from '../../../internal/testing/src/playwright/index'

// C15 订单管理参考应用 e2e：完整业务流程、异常态、乱序丢弃、主题与视口适配。
// N02 起 <768px 视口渲染订单摘要卡片（无表格 DOM）：桌面视口保留原表格断言，
// 移动视口断言等价业务行为（卡片/选择/批量/排序/分页），不删除任何既有测试。
// 应用 dev server 由 Playwright webServer 启动（FIT_ADMIN_PORT，默认 5148）。

const ADMIN_URL = 'http://localhost:' + (process.env.FIT_ADMIN_TEST_PORT ?? 5148)

test.use({ baseURL: ADMIN_URL })

function isMobile(page: Page): boolean {
  return (page.viewportSize()?.width ?? 1440) < 768
}

function rows(page: Page) {
  return isMobile(page)
    ? page.locator('[data-testid="admin-order-card"]')
    : page.locator('[data-testid="admin-table"] .fit-table__row')
}

function rowCheckbox(page: Page, index: number) {
  return rows(page).nth(index).locator('label.fit-checkbox')
}

async function openApp(page: Page, theme: 'light' | 'dark' = 'light'): Promise<void> {
  await page.goto(`/?theme=${theme}`)
  await expect(rows(page)).toHaveCount(5)
  const loadingCover = isMobile(page)
    ? page.locator('[data-testid="admin-mobile-list"] .fit-loading--cover')
    : page.locator('[data-testid="admin-table"] .fit-loading--cover')
  await expect(loadingCover).toHaveCount(0)
}

// 移动端筛选区默认折叠：与日期/客户/刷新/重置交互前需展开（桌面视口空操作）。
async function ensureFiltersVisible(page: Page): Promise<void> {
  if (!isMobile(page)) return
  const toggle = page.locator('[data-testid="admin-filter-toggle"]')
  if ((await toggle.count()) === 0) return
  if ((await toggle.getAttribute('aria-expanded')) !== 'true') {
    await toggle.click()
  }
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
}

async function openDebug(page: Page): Promise<void> {
  await page.getByRole('tab', { name: '模拟与日志' }).click()
  await expect(page.locator('[data-testid="admin-debug"]')).toBeVisible()
}

async function openOrders(page: Page): Promise<void> {
  await page.getByRole('tab', { name: '订单列表' }).click()
  await expect(page.locator('[data-testid="admin-orders"]')).toBeVisible()
}

async function toggleSim(page: Page, testId: string): Promise<void> {
  await openDebug(page)
  await page.locator(`[data-testid="${testId}"]`).click()
  await openOrders(page)
}

test('完整流程：筛选 → 编辑 → 校验 → 上传 → 保存 → 刷新', async ({ page }) => {
  await openApp(page)
  await expect(page.locator('[data-testid="admin-pagination"]')).toContainText('共 23 条')

  const keyword = page.locator('[data-testid="admin-keyword"] input')
  await keyword.fill('星河')
  await keyword.press('Enter')
  await expect(rows(page)).toHaveCount(3)
  await expect(rows(page).first()).toContainText('ORD-2026-1001')

  await ensureFiltersVisible(page)
  await page.locator('[data-testid="admin-date-range"] button').first().click()
  await page.getByRole('button', { name: '12 月上旬' }).click()
  await expect(rows(page)).toHaveCount(1)
  await expect(rows(page).first()).toContainText('ORD-2026-1015')

  await ensureFiltersVisible(page)
  await page.click('[data-testid="admin-reset-filters"]')
  await expect(rows(page)).toHaveCount(5)
  await expect(keyword).toHaveValue('')

  await ensureFiltersVisible(page)
  const customerInput = page.locator('[data-testid="admin-customer-filter"] input')
  const dropdown = page.locator('.fit-select__dropdown:visible')
  await customerInput.click()
  await customerInput.fill('白鹭')
  await expect(dropdown.getByRole('option', { name: /白鹭文旅/ })).toBeVisible()
  await dropdown.getByRole('option', { name: /白鹭文旅/ }).click()
  await expect(page.locator('[data-testid="admin-empty"]')).toBeVisible()
  await page.click('[data-testid="admin-empty-reset"]')
  await expect(rows(page)).toHaveCount(5)

  await customerInput.click()
  await customerInput.fill('星河')
  await expect(dropdown.getByRole('option', { name: /星河科技/ })).toBeVisible()
  await dropdown.getByRole('option', { name: /星河科技/ }).click()
  await expect(rows(page)).toHaveCount(3)

  await page.click('[data-testid="admin-edit-ORD-2026-1001"]')
  await expect(page.locator('[data-testid="admin-drawer"]')).toBeVisible()

  const product = page.locator('[data-testid="admin-form-product"] input')
  await product.fill('')
  await page.click('[data-testid="admin-drawer-save"]')
  await expect(page.locator('.fit-form-item__error').first()).toContainText('请输入商品名称')

  await product.fill('智能温控器 Pro 升级版')
  const amount = page.locator('[data-testid="admin-form-amount"] input')
  await amount.fill('3600')
  await amount.blur()
  await page.locator('[data-testid="admin-form-status"]').click()
  await dropdown.getByRole('option', { name: '已付款' }).click()

  await page.locator('[data-testid="admin-form-upload"] input[type=file]').setInputFiles({
    name: '验收单.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('C15 acceptance'),
  })
  await expect(page.locator('[data-testid="admin-form-upload"] .fit-upload__item')).toHaveCount(2)
  await expect(page.locator('[data-testid="admin-form-upload"]')).toContainText('验收单.txt')
  await expect(
    page.locator('[data-testid="admin-form-upload"] .fit-upload__item.is-success'),
  ).toHaveCount(2)

  await page.click('[data-testid="admin-drawer-save"]')
  await expect(page.locator('[data-testid="admin-drawer"]')).toHaveCount(0)
  await expect(rows(page).first()).toContainText('智能温控器 Pro 升级版')
  await expect(rows(page).first()).toContainText('¥3,600.00')
  await expect(page.locator('[data-testid="admin-status-ORD-2026-1001"]')).toHaveText('已付款')

  await ensureFiltersVisible(page)
  await page.click('[data-testid="admin-refresh"]')
  await expect(rows(page).first()).toContainText('智能温控器 Pro 升级版')
  await expect(page.locator('[data-testid="admin-status-ORD-2026-1001"]')).toHaveText('已付款')

  await openDebug(page)
  await expect(page.locator('[data-testid="admin-stats-saves"]')).toHaveText('1')
  await expect(page.locator('[data-testid="admin-stats-uploads"]')).toHaveText('1')
})

test('服务端排序及取消排序', async ({ page }) => {
  await openApp(page)
  if (isMobile(page)) {
    // 移动端无表头排序触发器：排序控件承载等价业务能力
    const sortSelect = page.locator('[data-testid="admin-mobile-sort"]')
    const dropdown = page.locator('.fit-select__dropdown:visible')
    await sortSelect.click()
    await dropdown.getByRole('option', { name: '金额升序' }).click()
    await expect(rows(page).first()).toContainText('ORD-2026-1009')
    await expect(rows(page).first()).toContainText('¥760.00')
    await sortSelect.click()
    await dropdown.getByRole('option', { name: '金额降序' }).click()
    await expect(rows(page).first()).toContainText('ORD-2026-1010')
    await expect(rows(page).first()).toContainText('¥6,800.00')
    await sortSelect.click()
    await dropdown.getByRole('option', { name: '默认排序' }).click()
    await expect(rows(page).first()).toContainText('ORD-2026-1001')
    await sortSelect.click()
    await dropdown.getByRole('option', { name: '订单号降序' }).click()
    await expect(rows(page).first()).toContainText('ORD-2026-1023')
    return
  }
  const amountSort = page.locator('.fit-table__sort-trigger[aria-label="按金额排序"]')
  await amountSort.click()
  await expect(rows(page).first()).toContainText('ORD-2026-1009')
  await expect(rows(page).first()).toContainText('¥760.00')
  await amountSort.click()
  await expect(rows(page).first()).toContainText('ORD-2026-1010')
  await expect(rows(page).first()).toContainText('¥6,800.00')
  await amountSort.click()
  await expect(rows(page).first()).toContainText('ORD-2026-1001')

  const idSort = page.locator('.fit-table__sort-trigger[aria-label="按订单号排序"]')
  await idSort.click()
  await expect(rows(page).first()).toContainText('ORD-2026-1001')
  await idSort.click()
  await expect(rows(page).first()).toContainText('ORD-2026-1023')
})

test('分页、跨页勾选与批量操作', async ({ page }) => {
  await openApp(page)
  await rowCheckbox(page, 0).click()
  await expect(page.locator('[data-testid="admin-selected-count"]')).toHaveText('已选 1 项')

  await page.getByRole('button', { name: '第 2 页' }).click()
  await expect(rows(page).first()).toContainText('ORD-2026-1006')
  await rowCheckbox(page, 0).click()
  await expect(page.locator('[data-testid="admin-selected-count"]')).toHaveText('已选 2 项')

  await page.click('[data-testid="admin-batch-ship"]')
  await expect(page.locator('[data-testid="admin-batch-result"]')).toHaveText(
    '已更新 1 个，跳过 1 个',
  )
  await expect(page.locator('[data-testid="admin-selected-count"]')).toHaveText('已选 0 项')
  await expect(page.locator('[data-testid="admin-status-ORD-2026-1006"]')).toHaveText('已发货')

  await rowCheckbox(page, 0).click()
  await rowCheckbox(page, 1).click()
  await page.click('[data-testid="admin-batch-complete"]')
  await expect(page.locator('[data-testid="admin-batch-result"]')).toHaveText(
    '已更新 2 个，跳过 0 个',
  )
  await expect(page.locator('[data-testid="admin-status-ORD-2026-1006"]')).toHaveText('已完成')

  await rowCheckbox(page, 0).click()
  await rowCheckbox(page, 1).click()
  await page.click('[data-testid="admin-batch-cancel"]')
  await expect(page.locator('[data-testid="admin-confirm-cancel"]')).toBeVisible()
  await page.click('[data-testid="admin-confirm-cancel-cancel"]')
  await expect(page.locator('[data-testid="admin-confirm-cancel"]')).toBeHidden()
  await page.click('[data-testid="admin-batch-cancel"]')
  await page.click('[data-testid="admin-confirm-cancel-ok"]')
  await expect(page.locator('[data-testid="admin-batch-result"]')).toHaveText(
    '已更新 0 个，跳过 2 个',
  )

  await page.getByRole('button', { name: '第 1 页' }).click()
  await expect(rows(page).first()).toContainText('ORD-2026-1001')
  await rowCheckbox(page, 0).click()
  await page.click('[data-testid="admin-batch-cancel"]')
  await page.click('[data-testid="admin-confirm-cancel-ok"]')
  await expect(page.locator('[data-testid="admin-batch-result"]')).toHaveText(
    '已更新 1 个，跳过 0 个',
  )
  await expect(page.locator('[data-testid="admin-status-ORD-2026-1001"]')).toHaveText('已取消')
})

test('空数据态与重置筛选恢复', async ({ page }) => {
  await openApp(page)
  await toggleSim(page, 'admin-sim-empty')
  await ensureFiltersVisible(page)
  await page.click('[data-testid="admin-refresh"]')
  await expect(page.locator('[data-testid="admin-empty"]')).toBeVisible()
  await expect(rows(page)).toHaveCount(0)
  await page.click('[data-testid="admin-empty-reset"]')
  await expect(rows(page)).toHaveCount(5)
  await expect(page.locator('[data-testid="admin-empty"]')).toHaveCount(0)
})

test('加载中状态与延迟模拟', async ({ page }) => {
  await openApp(page)
  await openDebug(page)
  await page.locator('[data-testid="admin-sim-delay"]').click()
  await page
    .locator('.fit-select__dropdown:visible')
    .getByRole('option', { name: '1200 ms（很慢）' })
    .click()
  await openOrders(page)
  await ensureFiltersVisible(page)
  await page.click('[data-testid="admin-refresh"]')
  const loadingCover = isMobile(page)
    ? page.locator('[data-testid="admin-mobile-list"] .fit-loading--cover')
    : page.locator('[data-testid="admin-table"] .fit-loading--cover')
  await expect(loadingCover).toBeVisible()
  await expect(loadingCover).toHaveCount(0, {
    timeout: 5000,
  })
  await expect(rows(page)).toHaveCount(5)
})

test('列表失败与重试', async ({ page }) => {
  await openApp(page)
  await toggleSim(page, 'admin-sim-fail-list')
  await ensureFiltersVisible(page)
  await page.click('[data-testid="admin-refresh"]')
  await expect(page.locator('[data-testid="admin-list-error"]')).toBeVisible()
  await expect(page.locator('[data-testid="admin-list-error"]')).toContainText(
    '订单列表加载失败（模拟）',
  )
  await page.click('[data-testid="admin-retry"]')
  await expect(page.locator('[data-testid="admin-list-error"]')).toHaveCount(0)
  await expect(rows(page)).toHaveCount(5)
})

test('保存失败与重试', async ({ page }) => {
  await openApp(page)
  await toggleSim(page, 'admin-sim-fail-save')
  await page.click('[data-testid="admin-edit-ORD-2026-1001"]')
  await expect(page.locator('[data-testid="admin-drawer"]')).toBeVisible()
  await page.click('[data-testid="admin-drawer-save"]')
  await expect(page.locator('[data-testid="admin-save-error"]')).toBeVisible()
  await expect(page.locator('[data-testid="admin-save-error"]')).toContainText(
    '保存订单失败（模拟）',
  )
  await expect(page.locator('[data-testid="admin-drawer"]')).toBeVisible()
  await page.click('[data-testid="admin-drawer-save"]')
  await expect(page.locator('[data-testid="admin-drawer"]')).toHaveCount(0)
  await openDebug(page)
  await expect(page.locator('[data-testid="admin-stats-save-failures"]')).toHaveText('1')
  await expect(page.locator('[data-testid="admin-stats-saves"]')).toHaveText('1')
})

test('请求乱序：迟到响应被丢弃', async ({ page }) => {
  await openApp(page)
  await toggleSim(page, 'admin-sim-out-of-order')
  await ensureFiltersVisible(page)
  await page.click('[data-testid="admin-refresh"]')
  await page.getByRole('button', { name: '第 2 页' }).click()
  await expect(rows(page).first()).toContainText('ORD-2026-1006')
  await expect(page.locator('[data-testid="admin-activity-log"]')).toContainText('丢弃迟到响应', {
    timeout: 5000,
  })
  await openDebug(page)
  await expect(page.locator('[data-testid="admin-stats-discarded"]')).toHaveText('1')
  await expect(page.locator('[data-testid="admin-activity-item"]').first()).toContainText(
    '丢弃迟到响应',
  )
})

test('亮暗主题切换与持久化', async ({ page }) => {
  await openApp(page, 'light')
  await expect(page.locator('html')).toHaveAttribute('data-fit-theme', 'light')
  await expect(page.locator('[data-testid="admin-theme-state"]')).toHaveText('亮色主题')
  await page.click('[data-testid="admin-theme-toggle"]')
  await expect(page.locator('html')).toHaveAttribute('data-fit-theme', 'dark')
  await expect(page.locator('[data-testid="admin-theme-state"]')).toHaveText('暗色主题')
  expect(await page.evaluate(() => localStorage.getItem('fit-theme'))).toBe('dark')
  await page.goto('/')
  await expect(rows(page)).toHaveCount(5)
  await expect(page.locator('html')).toHaveAttribute('data-fit-theme', 'dark')
  await page.click('[data-testid="admin-theme-toggle"]')
  await expect(page.locator('html')).toHaveAttribute('data-fit-theme', 'light')
})

test('远程客户选择失败与重试', async ({ page }) => {
  await openApp(page)
  await toggleSim(page, 'admin-sim-fail-customer')
  await ensureFiltersVisible(page)
  const customerInput = page.locator('[data-testid="admin-customer-filter"] input')
  await customerInput.click()
  await customerInput.fill('星河')
  const dropdown = page.locator('.fit-select__dropdown:visible')
  await expect(dropdown).toContainText('客户列表加载失败')
  await dropdown.getByRole('button', { name: '重试' }).click()
  await expect(dropdown.getByRole('option', { name: /星河科技/ })).toBeVisible()
  await dropdown.getByRole('option', { name: /星河科技/ }).click()
  await expect(rows(page)).toHaveCount(3)
})

test('远程客户搜索输入后立即选择，防抖结果不覆盖已选客户', async ({ page }) => {
  await openApp(page)
  await ensureFiltersVisible(page)
  const customerInput = page.locator('[data-testid="admin-customer-filter"] input')
  await customerInput.click()
  await customerInput.fill('白')
  await page.keyboard.press('Enter')
  await expect(rows(page)).toHaveCount(3)
  await page.waitForTimeout(500)
  await expect(customerInput).toHaveValue('星河科技')
  await expect(rows(page)).toHaveCount(3)
})

test('附件上传失败与表单校验', async ({ page }) => {
  await openApp(page)
  await toggleSim(page, 'admin-sim-fail-upload')
  await page.click('[data-testid="admin-edit-ORD-2026-1001"]')
  await expect(page.locator('[data-testid="admin-drawer"]')).toBeVisible()
  await page.locator('[data-testid="admin-form-upload"] input[type=file]').setInputFiles({
    name: '失败附件.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('fail'),
  })
  await expect(
    page.locator('[data-testid="admin-form-upload"] .fit-upload__item.is-error'),
  ).toHaveCount(1)
  await page.click('[data-testid="admin-drawer-save"]')
  await expect(page.locator('.fit-form-item__error').first()).toContainText('存在上传失败的附件')
  await page.getByRole('button', { name: '移除 失败附件.txt' }).click()
  await expect(page.locator('[data-testid="admin-form-upload"] .fit-upload__item')).toHaveCount(1)
  await page.click('[data-testid="admin-drawer-save"]')
  await expect(page.locator('[data-testid="admin-drawer"]')).toHaveCount(0)
})

test('当前视口无横向溢出且抽屉适配视口', async ({ page }) => {
  await openApp(page)
  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }))
  expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth)
  await expect(page.locator('[data-testid="admin-edit-ORD-2026-1001"]')).toBeVisible()

  await page.click('[data-testid="admin-edit-ORD-2026-1001"]')
  await expect(page.locator('[data-testid="admin-drawer"]')).toBeVisible()
  const viewport = page.viewportSize()
  await expect
    .poll(async () => {
      const box = await page.locator('.fit-drawer__panel').boundingBox()
      return box ? Math.round(box.x + box.width) : Number.POSITIVE_INFINITY
    })
    .toBeLessThanOrEqual((viewport?.width ?? 0) + 1)
  const panelBox = await page.locator('.fit-drawer__panel').boundingBox()
  expect(panelBox).not.toBeNull()
  expect(panelBox!.x).toBeGreaterThanOrEqual(0)
  const overflowDrawer = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }))
  expect(overflowDrawer.scrollWidth).toBeLessThanOrEqual(overflowDrawer.clientWidth)
  await page.click('[data-testid="admin-drawer-cancel"]')
  await expect(page.locator('[data-testid="admin-drawer"]')).toHaveCount(0)

  await openDebug(page)
  const overflowDebug = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }))
  expect(overflowDebug.scrollWidth).toBeLessThanOrEqual(overflowDebug.clientWidth)
})
