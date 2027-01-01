import type { Page } from '@playwright/test'
import { expect, test } from '../../../internal/testing/src/playwright/index'

// N02 订单管理体验硬性断言：移动摘要布局、无横向滚动、抽屉表单占满与双列对齐、
// 错误聚焦、Esc 焦点还原、优先级突出规则、筛选折叠、排序控件与保存防重复提交。
// 同一测试在四视口执行，按视口分支断言等价业务行为（桌面表格 / <768px 订单卡片），
// 不使用 skip 跳过任何项目。

const ADMIN_URL = 'http://localhost:' + (process.env.FIT_ADMIN_TEST_PORT ?? 5148)

test.use({ baseURL: ADMIN_URL })

function isMobile(page: Page): boolean {
  return (page.viewportSize()?.width ?? 1440) < 768
}

function recordItems(page: Page) {
  return isMobile(page)
    ? page.locator('[data-testid="admin-order-card"]')
    : page.locator('[data-testid="admin-table"] .fit-table__row')
}

async function openApp(page: Page): Promise<void> {
  await page.goto('/?theme=light')
  await expect(recordItems(page)).toHaveCount(5)
  await expect(page.locator('.fit-loading--cover')).toHaveCount(0)
}

async function openDrawer(page: Page): Promise<void> {
  await page.click('[data-testid="admin-edit-ORD-2026-1001"]')
  await expect(page.locator('[data-testid="admin-drawer"]')).toBeVisible()
}

test('列表视口内无横向滚动，首条记录金额与状态直接可见', async ({ page }) => {
  await openApp(page)
  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }))
  expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth)

  if (isMobile(page)) {
    const mobile = await page.evaluate(() => {
      const scrollable: string[] = []
      const root = document.querySelector('[data-testid="admin-orders"]')
      if (root) {
        for (const el of root.querySelectorAll('*')) {
          const style = getComputedStyle(el)
          const scrollableX =
            (style.overflowX === 'auto' || style.overflowX === 'scroll') &&
            el.scrollWidth > el.clientWidth + 1
          if (scrollableX) {
            scrollable.push(
              `${el.tagName.toLowerCase()}.${String(el.className).split(' ').slice(0, 2).join('.')}`,
            )
          }
        }
      }
      function box(selector: string): { text: string; inViewport: boolean } | null {
        const el = document
          .querySelector('[data-testid="admin-order-card"]')
          ?.querySelector(selector)
        if (!el) return null
        const rect = el.getBoundingClientRect()
        return {
          text: el.textContent?.trim() ?? '',
          inViewport:
            rect.top >= 0 &&
            rect.left >= 0 &&
            rect.right <= document.documentElement.clientWidth &&
            rect.bottom <= window.innerHeight &&
            rect.width > 0,
        }
      }
      return {
        scrollable,
        id: box('.admin-order-card__id'),
        amount: box('.admin-order-card__amount'),
        status: box('[data-testid^="admin-status-"]'),
        edit: box('[data-testid^="admin-edit-"]'),
      }
    })
    expect(mobile.scrollable).toEqual([])
    expect(mobile.id?.inViewport).toBe(true)
    expect(mobile.id?.text).toBe('ORD-2026-1001')
    expect(mobile.amount?.inViewport).toBe(true)
    expect(mobile.amount?.text).toContain('¥3,200.00')
    expect(mobile.status?.inViewport).toBe(true)
    expect(mobile.status?.text).toBe('待付款')
    expect(mobile.edit?.inViewport).toBe(true)
  } else {
    const cells = await page.evaluate(() => {
      const row = document.querySelector('[data-testid="admin-table"] .fit-table__row')
      const amount = row?.querySelectorAll('td')[4]
      const status = row?.querySelectorAll('td')[5]
      function inViewport(el: Element | null | undefined): boolean {
        if (!el) return false
        const rect = el.getBoundingClientRect()
        return (
          rect.top >= 0 &&
          rect.left >= 0 &&
          rect.right <= document.documentElement.clientWidth &&
          rect.bottom <= window.innerHeight
        )
      }
      return {
        amount: { text: amount?.textContent?.trim() ?? '', visible: inViewport(amount) },
        status: { text: status?.textContent?.trim() ?? '', visible: inViewport(status) },
        viewportWidth: document.documentElement.clientWidth,
      }
    })
    expect(cells.amount.text).toBe('¥3,200.00')
    expect(cells.status.text).toBe('待付款')
    if (cells.viewportWidth >= 1200) {
      expect(cells.amount.visible).toBe(true)
      expect(cells.status.visible).toBe(true)
    }
  }
})

test('移动端订单卡片：摘要字段、可展开详情、选择与批量入口保留', async ({ page }) => {
  await openApp(page)
  if (isMobile(page)) {
    const cards = page.locator('[data-testid="admin-order-card"]')
    await expect(cards).toHaveCount(5)

    const first = cards.nth(0)
    await expect(first.locator('.admin-order-card__id')).toHaveText('ORD-2026-1001')
    await expect(first.locator('.admin-order-card__amount')).toContainText('¥3,200.00')
    await expect(first.locator('[data-testid="admin-status-ORD-2026-1001"]')).toHaveText('待付款')
    await expect(first.locator('[data-testid="admin-edit-ORD-2026-1001"]')).toBeVisible()

    const detail = first.locator('[data-testid="admin-card-detail-ORD-2026-1001"]')
    await expect(detail).toBeHidden()
    await first.locator('[data-testid="admin-card-toggle-ORD-2026-1001"]').click()
    await expect(detail).toBeVisible()
    await expect(detail).toContainText('星河科技')
    await expect(detail).toContainText('智能温控器 Pro')
    await expect(detail).toContainText('2026-12-20')
    await first.locator('[data-testid="admin-card-toggle-ORD-2026-1001"]').click()
    await expect(detail).toBeHidden()

    await first.locator('label.fit-checkbox').click()
    await expect(page.locator('[data-testid="admin-selected-count"]')).toHaveText('已选 1 项')
    await expect(page.locator('[data-testid="admin-batch-ship"]')).toBeEnabled()
    await page.locator('[data-testid="admin-clear-selection"]').click()
    await expect(page.locator('[data-testid="admin-selected-count"]')).toHaveText('已选 0 项')
  } else {
    await expect(page.locator('[data-testid="admin-order-card"]')).toHaveCount(0)
    await expect(page.locator('[data-testid="admin-table"]')).toBeVisible()
  }
})

test('移动端筛选默认只展示关键词，其余可折叠展开', async ({ page }) => {
  await openApp(page)
  const keyword = page.locator('[data-testid="admin-keyword"]')
  const dateField = page.locator('[data-testid="admin-date-range"]')
  const customerField = page.locator('[data-testid="admin-customer-filter"]')
  const refresh = page.locator('[data-testid="admin-refresh"]')
  const toggle = page.locator('[data-testid="admin-filter-toggle"]')

  if (isMobile(page)) {
    await expect(keyword).toBeVisible()
    await expect(toggle).toBeVisible()
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await expect(dateField).toBeHidden()
    await expect(customerField).toBeHidden()
    await expect(refresh).toBeHidden()
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await expect(dateField).toBeVisible()
    await expect(customerField).toBeVisible()
    await expect(refresh).toBeVisible()
    await toggle.click()
    await expect(dateField).toBeHidden()
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  } else {
    await expect(keyword).toBeVisible()
    await expect(dateField).toBeVisible()
    await expect(customerField).toBeVisible()
    await expect(refresh).toBeVisible()
    await expect(toggle).toHaveCount(0)
  }
})

test('移动端保留排序：排序控件与桌面表头排序业务等价', async ({ page }) => {
  await openApp(page)
  if (isMobile(page)) {
    const sortSelect = page.locator('[data-testid="admin-mobile-sort"]')
    await sortSelect.click()
    const dropdown = page.locator('.fit-select__dropdown:visible')
    await dropdown.getByRole('option', { name: '金额升序' }).click()
    await expect(recordItems(page).first()).toContainText('ORD-2026-1009')
    await expect(recordItems(page).first()).toContainText('¥760.00')

    await sortSelect.click()
    await page
      .locator('.fit-select__dropdown:visible')
      .getByRole('option', { name: '金额降序' })
      .click()
    await expect(recordItems(page).first()).toContainText('ORD-2026-1010')
    await expect(recordItems(page).first()).toContainText('¥6,800.00')

    await sortSelect.click()
    await page
      .locator('.fit-select__dropdown:visible')
      .getByRole('option', { name: '默认排序' })
      .click()
    await expect(recordItems(page).first()).toContainText('ORD-2026-1001')

    await sortSelect.click()
    await page
      .locator('.fit-select__dropdown:visible')
      .getByRole('option', { name: '订单号降序' })
      .click()
    await expect(recordItems(page).first()).toContainText('ORD-2026-1023')
  } else {
    await expect(page.locator('.fit-table__sort-trigger')).toHaveCount(3)
    await expect(page.locator('[data-testid="admin-mobile-sort"]')).toHaveCount(0)
  }
})

test('优先级仅突出高优先级与异常值', async ({ page }) => {
  await openApp(page)
  if (isMobile(page)) {
    const firstCard = page.locator('[data-testid="admin-order-card"]').nth(0)
    await firstCard.locator('[data-testid="admin-card-toggle-ORD-2026-1001"]').click()
    await expect(
      firstCard.locator('[data-testid="admin-card-detail-ORD-2026-1001"] .fit-tag--danger'),
    ).toHaveText('高')

    const secondCard = page.locator('[data-testid="admin-order-card"]').nth(1)
    await secondCard.locator('[data-testid="admin-card-toggle-ORD-2026-1002"]').click()
    await expect(
      secondCard.locator('[data-testid="admin-card-detail-ORD-2026-1002"] .fit-tag'),
    ).toHaveCount(0)
    await expect(
      secondCard.locator('[data-testid="admin-card-detail-ORD-2026-1002"]'),
    ).toContainText('普通')
  } else {
    const firstRow = page.locator('.fit-table__row').nth(0)
    await expect(firstRow.locator('td').nth(6).locator('.fit-tag--danger')).toHaveText('高')

    const normalRow = page.locator('.fit-table__row').nth(1)
    await expect(normalRow.locator('td').nth(6).locator('.fit-tag')).toHaveCount(0)
    await expect(normalRow.locator('td').nth(6)).toContainText('普通')
  }
})

test('抽屉表单控件占满分配宽度，双列行对齐', async ({ page }) => {
  await openApp(page)
  await openDrawer(page)
  const mobile = isMobile(page)
  const metrics = await page.evaluate(() => {
    function itemOf(testId: string): HTMLElement | null {
      return document.querySelector(`[data-testid="${testId}"]`)?.closest('.fit-form-item') ?? null
    }
    function measure(testId: string): { controlWidth: number; left: number; right: number } | null {
      const item = itemOf(testId)
      const control = item?.querySelector(
        '.fit-input, .fit-textarea, .fit-select, .fit-input-number, .fit-upload',
      )
      if (!control) return null
      const ctr = control.getBoundingClientRect()
      return {
        controlWidth: Math.round(ctr.width),
        left: Math.round(ctr.left),
        right: Math.round(ctr.right),
      }
    }
    const form = document.querySelector('[data-testid="admin-order-form"]')
    return {
      formWidth: form ? Math.round(form.getBoundingClientRect().width) : 0,
      items: {
        product: measure('admin-form-product'),
        amount: measure('admin-form-amount'),
        status: measure('admin-form-status'),
        contact: measure('admin-form-contact'),
        phone: measure('admin-form-phone'),
        address: measure('admin-form-address'),
        note: measure('admin-form-note'),
        upload: measure('admin-form-upload'),
      },
    }
  })
  const { items, formWidth } = metrics

  // 独占整行的字段需占满表单内容区（≥95%），含移动端单列下的成对字段
  const standaloneKeys = mobile
    ? (['product', 'address', 'note', 'upload', 'amount', 'status', 'contact', 'phone'] as const)
    : (['product', 'address', 'note', 'upload'] as const)
  for (const key of standaloneKeys) {
    const item = items[key]
    expect(item, key).not.toBeNull()
    expect(item!.controlWidth, key).toBeGreaterThanOrEqual(Math.floor(formWidth * 0.95))
  }

  if (!mobile) {
    // 成对字段各占双列网格的一半（间距 12px），宽度不低于 95% 分配宽度
    const cellWidth = Math.floor((formWidth - 12) / 2)
    for (const key of ['amount', 'status', 'contact', 'phone'] as const) {
      const item = items[key]
      expect(item, key).not.toBeNull()
      expect(item!.controlWidth, key).toBeGreaterThanOrEqual(Math.floor(cellWidth * 0.95))
    }
    const leftEdges = ['amount', 'contact'].map((key) => items[key]!.left)
    const rightEdges = ['status', 'phone'].map((key) => items[key]!.right)
    expect(Math.max(...leftEdges) - Math.min(...leftEdges)).toBeLessThanOrEqual(2)
    expect(Math.max(...rightEdges) - Math.min(...rightEdges)).toBeLessThanOrEqual(2)
  }
})

test('输入非法电话保存后焦点回到电话字段', async ({ page }) => {
  await openApp(page)
  await openDrawer(page)
  const phone = page.locator('[data-testid="admin-form-phone"] input')
  await phone.fill('123')
  await page.click('[data-testid="admin-drawer-save"]')
  await expect(page.locator('.fit-form-item__error').first()).toContainText('请输入 11 位手机号')
  await expect(phone).toBeFocused()
})

test('Esc 关闭抽屉后焦点回到原编辑按钮', async ({ page }) => {
  await openApp(page)
  await openDrawer(page)
  await page.keyboard.press('Escape')
  await expect(page.locator('[data-testid="admin-drawer"]')).toHaveCount(0)
  await expect(page.locator('[data-testid="admin-edit-ORD-2026-1001"]')).toBeFocused()
})

test('移动端编辑抽屉单列布局', async ({ page }) => {
  await openApp(page)
  await openDrawer(page)
  const rows = await page.evaluate(() => {
    function rectOf(testId: string): DOMRect | null {
      return document.querySelector(`[data-testid="${testId}"]`)?.getBoundingClientRect() ?? null
    }
    const amount = rectOf('admin-form-amount')
    const status = rectOf('admin-form-status')
    return { amount, status }
  })
  if (isMobile(page)) {
    expect(rows.amount).not.toBeNull()
    expect(rows.status).not.toBeNull()
    expect(rows.amount!.bottom).toBeLessThanOrEqual(rows.status!.top + 1)
  } else {
    expect(rows.amount!.top).toBeCloseTo(rows.status!.top, 0)
  }
})

test('保存期间禁止重复提交：保存中按钮禁用且只提交一次', async ({ page }) => {
  await openApp(page)
  await page.getByRole('tab', { name: '模拟与日志' }).click()
  await page.locator('[data-testid="admin-sim-delay"]').click()
  await page
    .locator('.fit-select__dropdown:visible')
    .getByRole('option', { name: '1200 ms（很慢）' })
    .click()
  await page.getByRole('tab', { name: '订单列表' }).click()
  await expect(recordItems(page)).toHaveCount(5)

  await openDrawer(page)
  const save = page.locator('[data-testid="admin-drawer-save"]')
  await save.click()
  await expect(save).toHaveAttribute('aria-busy', 'true')
  await expect(save).toBeDisabled()
  await save.click({ force: true })
  await expect(page.locator('[data-testid="admin-drawer"]')).toHaveCount(0, { timeout: 5000 })

  await page.getByRole('tab', { name: '模拟与日志' }).click()
  await expect(page.locator('[data-testid="admin-stats-saves"]')).toHaveText('1')
})
