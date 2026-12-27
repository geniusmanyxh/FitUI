import { expect, test } from '../../../internal/testing/src/playwright/index'

// B02 FitDateRangePicker e2e：打 playground 独立演示页（/demo/core/date-range-picker/<示例>）。
// 覆盖双面板、区间选择、快捷范围、键盘、清空、禁用日期、明暗主题与移动端适配。

function dayLocator(panel: import('@playwright/test').Locator, date: string) {
  return panel.locator(`.fit-date-range-picker__day[data-date="${date}"]:not(.is-outside)`)
}

async function localDate(page: import('@playwright/test').Page, offsetDays: number) {
  return page.evaluate((offset) => {
    const date = new Date()
    date.setDate(date.getDate() + offset)
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }, offsetDays)
}

test('DateRangePicker：点击打开双面板、选择区间、关闭并回显', async ({ page }) => {
  await page.goto('/demo/core/date-range-picker/basic?theme=light')
  const picker = page.getByTestId('date-range-picker-basic')
  const trigger = picker.locator('.fit-date-range-picker__trigger')
  await expect(trigger).toHaveAttribute('aria-expanded', 'false')
  await expect(trigger).toContainText('2026-12-08 至 2026-12-18')
  await trigger.click()
  await expect(trigger).toHaveAttribute('aria-expanded', 'true')
  const panel = page.locator('.fit-date-range-picker__panel:visible')
  await expect(panel).toBeVisible()
  await expect(panel).toHaveAttribute('role', 'dialog')
  await expect(panel).toHaveAttribute('aria-label', '选择日期范围')
  await expect(panel.locator('[role="grid"]')).toHaveCount(2)
  await expect(panel.locator('.fit-date-range-picker__month')).toHaveText([
    '2026年12月',
    '2027年1月',
  ])
  await expect(panel.locator('.fit-date-range-picker__day')).toHaveCount(84)
  await expect(panel.locator('td[aria-selected="true"]')).toHaveCount(11)
  await expect(dayLocator(panel, '2026-12-08')).toHaveClass(/is-range-start/)
  await expect(dayLocator(panel, '2026-12-18')).toHaveClass(/is-range-end/)
  await expect(dayLocator(panel, '2026-12-12')).toHaveClass(/is-in-range/)
  await dayLocator(panel, '2026-12-10').click()
  await expect(panel).toBeVisible()
  await expect(dayLocator(panel, '2026-12-10')).toHaveClass(/is-range-start/)
  await dayLocator(panel, '2026-12-15').click()
  await expect(page.getByTestId('date-range-picker-basic-state')).toHaveText(
    '2026-12-10 ~ 2026-12-15',
  )
  await expect(trigger).toContainText('2026-12-10 至 2026-12-15')
  await expect(trigger).toHaveAttribute('aria-expanded', 'false')
  await expect(panel).toBeHidden()
  // 空值选择器：占位文本、选择今日区间与 Escape 关闭
  const empty = page.getByTestId('date-range-picker-empty')
  await expect(empty.locator('.fit-date-range-picker__value')).toHaveText('请选择日期范围')
  await empty.locator('.fit-date-range-picker__trigger').click()
  const emptyPanel = page.locator('.fit-date-range-picker__panel:visible')
  await expect(emptyPanel).toBeVisible()
  const today = await localDate(page, 0)
  const tomorrow = await localDate(page, 1)
  await dayLocator(emptyPanel, today).click()
  await dayLocator(emptyPanel, tomorrow).click()
  await expect(page.getByTestId('date-range-picker-empty-state')).toHaveText(
    `${today} ~ ${tomorrow}`,
  )
  await empty.locator('.fit-date-range-picker__trigger').click()
  await expect(emptyPanel).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(emptyPanel).toBeHidden()
})

test('DateRangePicker：键盘导航（方向键/PageUp/PageDown/Home/End/Enter/Escape）与焦点还原', async ({
  page,
}) => {
  await page.goto('/demo/core/date-range-picker/basic?theme=light')
  const picker = page.getByTestId('date-range-picker-basic')
  const trigger = picker.locator('.fit-date-range-picker__trigger')
  await trigger.focus()
  await page.keyboard.press('ArrowDown')
  await expect(trigger).toHaveAttribute('aria-expanded', 'true')
  const panel = page.locator('.fit-date-range-picker__panel:visible')
  await expect(panel).toBeVisible()
  const active = panel.locator('.fit-date-range-picker__day[tabindex="0"]')
  await expect(active).toHaveAttribute('data-date', '2026-12-08')
  await expect(active).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect(active).toHaveAttribute('data-date', '2026-12-09')
  await expect(active).toBeFocused()
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('ArrowDown')
  await expect(active).toHaveAttribute('data-date', '2026-12-15')
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('Home')
  await expect(active).toHaveAttribute('data-date', '2026-12-07')
  await page.keyboard.press('End')
  await expect(active).toHaveAttribute('data-date', '2026-12-13')
  await page.keyboard.press('PageDown')
  await expect(active).toHaveAttribute('data-date', '2027-01-13')
  await expect(panel.locator('.fit-date-range-picker__month')).toHaveText([
    '2026年12月',
    '2027年1月',
  ])
  await page.keyboard.press('PageDown')
  await expect(active).toHaveAttribute('data-date', '2027-02-13')
  await expect(panel.locator('.fit-date-range-picker__month')).toHaveText([
    '2027年1月',
    '2027年2月',
  ])
  await page.keyboard.press('Shift+PageUp')
  await expect(active).toHaveAttribute('data-date', '2026-02-13')
  await expect(panel.locator('.fit-date-range-picker__month')).toHaveText([
    '2026年2月',
    '2026年3月',
  ])
  await page.keyboard.press('PageUp')
  await expect(active).toHaveAttribute('data-date', '2026-01-13')
  await expect(panel.locator('.fit-date-range-picker__month')).toHaveText([
    '2026年1月',
    '2026年2月',
  ])
  await page.keyboard.press('Enter')
  await expect(panel).toBeVisible()
  await page.keyboard.press('ArrowRight')
  await expect(active).toHaveAttribute('data-date', '2026-01-14')
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('date-range-picker-basic-state')).toHaveText(
    '2026-01-13 ~ 2026-01-14',
  )
  await expect(trigger).toHaveAttribute('aria-expanded', 'false')
  await expect(trigger).toBeFocused()
  // Escape 关闭并还原焦点
  await page.keyboard.press('Enter')
  await expect(panel).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(trigger).toHaveAttribute('aria-expanded', 'false')
  await expect(trigger).toBeFocused()
})

test('DateRangePicker：清空、快捷范围与 v-model:open 受控', async ({ page }) => {
  await page.goto('/demo/core/date-range-picker/features?theme=light')
  const clearable = page.getByTestId('date-range-picker-clearable')
  const clearTrigger = clearable.locator('.fit-date-range-picker__trigger')
  await expect(clearTrigger).toContainText('2026-12-08 至 2026-12-18')
  await clearable.hover()
  const clearBtn = clearable.getByRole('button', { name: '清空', exact: true })
  await expect(clearBtn).toBeVisible()
  await clearBtn.click()
  await expect(page.getByTestId('date-range-picker-clearable-state')).toHaveText('空')
  await expect(clearTrigger).toContainText('请选择日期范围')
  // 快捷范围：最近 7 天
  const presets = page.getByTestId('date-range-picker-presets')
  await presets.locator('.fit-date-range-picker__trigger').click()
  const panel = page.locator('.fit-date-range-picker__panel:visible')
  await expect(panel.locator('.fit-date-range-picker__preset')).toHaveCount(3)
  const start = await localDate(page, -6)
  const end = await localDate(page, 0)
  await panel.getByRole('button', { name: '最近 7 天' }).click()
  await expect(page.getByTestId('date-range-picker-presets-state')).toHaveText(`${start} ~ ${end}`)
  await expect(panel).toBeHidden()
  // v-model:open 受控
  const controlled = page.getByTestId('date-range-picker-controlled')
  await expect(page.getByTestId('date-range-picker-open-state')).toHaveText('关')
  await controlled.locator('.fit-date-range-picker__trigger').click()
  await expect(page.getByTestId('date-range-picker-open-state')).toHaveText('开')
  await expect(page.locator('.fit-date-range-picker__panel:visible')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByTestId('date-range-picker-open-state')).toHaveText('关')
})

test('DateRangePicker：禁用日期、min/max 边界与区间内禁用策略', async ({ page }) => {
  await page.goto('/demo/core/date-range-picker/features?theme=light')
  const picker = page.getByTestId('date-range-picker-disabled')
  await picker.locator('.fit-date-range-picker__trigger').click()
  const panel = page.locator('.fit-date-range-picker__panel:visible')
  await expect(panel.locator('.fit-date-range-picker__month')).toHaveText([
    '2026年12月',
    '2027年1月',
  ])
  const disabledDay = dayLocator(panel, '2026-12-25')
  await expect(disabledDay).toHaveAttribute('aria-disabled', 'true')
  await expect(disabledDay).toHaveClass(/is-disabled/)
  await disabledDay.click({ force: true })
  await expect(page.getByTestId('date-range-picker-disabled-state')).toHaveText(
    '2026-12-08 ~ 2026-12-18',
  )
  await expect(panel).toBeVisible()
  await expect(
    panel.locator('.fit-date-range-picker__day[data-date="2026-11-30"]'),
  ).toHaveAttribute('aria-disabled', 'true')
  await expect(dayLocator(panel, '2027-01-01')).toHaveAttribute('aria-disabled', 'true')
  // 区间可跨越禁用日期（仅端点受限）
  await dayLocator(panel, '2026-12-10').click()
  await dayLocator(panel, '2026-12-28').click()
  await expect(page.getByTestId('date-range-picker-disabled-state')).toHaveText(
    '2026-12-10 ~ 2026-12-28',
  )
  await expect(panel).toBeHidden()
  await picker.locator('.fit-date-range-picker__trigger').click()
  await expect(dayLocator(panel, '2026-12-25')).toHaveClass(/is-in-range/)
  await expect(dayLocator(panel, '2026-12-25')).toHaveClass(/is-disabled/)
})

test('DateRangePicker：状态类与表单校验联动', async ({ page }) => {
  await page.goto('/demo/core/date-range-picker/states?theme=light')
  await expect(page.getByTestId('date-range-picker-sm')).toHaveClass(/fit-date-range-picker--sm/)
  await expect(page.getByTestId('date-range-picker-md')).toHaveClass(/fit-date-range-picker--md/)
  await expect(page.getByTestId('date-range-picker-lg')).toHaveClass(/fit-date-range-picker--lg/)
  await expect(
    page.getByTestId('date-range-picker-disabled').locator('.fit-date-range-picker__trigger'),
  ).toBeDisabled()
  const readonly = page.getByTestId('date-range-picker-readonly')
  await expect(readonly).toHaveClass(/is-readonly/)
  await readonly.locator('.fit-date-range-picker__trigger').click()
  await expect(page.locator('.fit-date-range-picker__panel:visible')).toHaveCount(0)
  await expect(page.getByTestId('date-range-picker-error')).toHaveClass(/is-error/)
  await expect(
    page.getByTestId('date-range-picker-error').locator('.fit-date-range-picker__trigger'),
  ).toHaveAttribute('aria-invalid', 'true')
  await page.getByTestId('date-range-picker-form-validate').click()
  await expect(page.locator('.fit-form-item__error')).toHaveText('请选择日期范围')
  await expect(page.getByTestId('date-range-picker-form-result')).toHaveText('false')
  const formPicker = page.getByTestId('date-range-picker-form-range')
  await formPicker.locator('.fit-date-range-picker__trigger').click()
  const panel = page.locator('.fit-date-range-picker__panel:visible')
  const today = await localDate(page, 0)
  await dayLocator(panel, today).click()
  await dayLocator(panel, today).click()
  await expect(page.locator('.fit-form-item__error')).toHaveCount(0)
  await expect(formPicker.locator('.fit-date-range-picker__trigger')).toContainText(
    `${today} 至 ${today}`,
  )
  await expect(
    page
      .getByTestId('date-range-picker-form-disabled-range')
      .locator('.fit-date-range-picker__trigger'),
  ).toBeDisabled()
})

test('DateRangePicker：暗色主题浮层继承 data-fit-theme 与真实配色切换', async ({ page }) => {
  await page.goto('/demo/core/date-range-picker/basic?theme=dark')
  await page
    .getByTestId('date-range-picker-basic')
    .locator('.fit-date-range-picker__trigger')
    .click()
  const darkPanel = page.locator('.fit-date-range-picker__panel:visible')
  await expect(darkPanel).toBeVisible()
  await expect(darkPanel).toHaveAttribute('data-fit-theme', 'dark')
  const darkBg = await darkPanel.evaluate((el) => getComputedStyle(el).backgroundColor)
  await page.goto('/demo/core/date-range-picker/basic?theme=light')
  await page
    .getByTestId('date-range-picker-basic')
    .locator('.fit-date-range-picker__trigger')
    .click()
  const lightPanel = page.locator('.fit-date-range-picker__panel:visible')
  await expect(lightPanel).toHaveAttribute('data-fit-theme', 'light')
  const lightBg = await lightPanel.evaluate((el) => getComputedStyle(el).backgroundColor)
  expect(darkBg).not.toBe(lightBg)
})

test('DateRangePicker：浮层不超出视口、双面板布局与触控尺寸', async ({ page }) => {
  await page.goto('/demo/core/date-range-picker/basic?theme=light')
  await page
    .getByTestId('date-range-picker-basic')
    .locator('.fit-date-range-picker__trigger')
    .click()
  const panel = page.locator('.fit-date-range-picker__panel:visible')
  await expect(panel).toBeVisible()
  const box = await panel.boundingBox()
  const viewport = page.viewportSize()!
  expect(box).not.toBeNull()
  expect(box!.x).toBeGreaterThanOrEqual(0)
  expect(box!.x + box!.width).toBeLessThanOrEqual(viewport.width)
  expect(box!.y).toBeGreaterThanOrEqual(0)
  expect(box!.y + box!.height).toBeLessThanOrEqual(viewport.height)
  const leftBox = await panel.locator('[data-panel="left"]').boundingBox()
  const rightBox = await panel.locator('[data-panel="right"]').boundingBox()
  expect(leftBox).not.toBeNull()
  expect(rightBox).not.toBeNull()
  if (viewport.width <= 640) {
    expect(rightBox!.y).toBeGreaterThan(leftBox!.y)
  } else {
    expect(rightBox!.x).toBeGreaterThan(leftBox!.x)
  }
  const dayBox = await panel.locator('.fit-date-range-picker__day').first().boundingBox()
  expect(dayBox!.width).toBeGreaterThanOrEqual(24)
  expect(dayBox!.height).toBeGreaterThanOrEqual(24)
  const navBox = await panel.locator('.fit-date-range-picker__nav').first().boundingBox()
  expect(navBox!.width).toBeGreaterThanOrEqual(24)
  expect(navBox!.height).toBeGreaterThanOrEqual(24)
})

test('DateRangePicker：外部点击关闭与 Tab 焦点圈定', async ({ page }) => {
  await page.goto('/demo/core/date-range-picker/basic?theme=light')
  const trigger = page
    .getByTestId('date-range-picker-basic')
    .locator('.fit-date-range-picker__trigger')
  await trigger.click()
  const panel = page.locator('.fit-date-range-picker__panel:visible')
  await expect(panel).toBeVisible()
  await page.mouse.click(5, 5)
  await expect(panel).toBeHidden()
  await trigger.click()
  await expect(panel).toBeVisible()
  const focusables = panel.locator('button:not([tabindex="-1"])')
  const count = await focusables.count()
  await focusables.nth(count - 1).focus()
  await page.keyboard.press('Tab')
  await expect(focusables.first()).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(focusables.nth(count - 1)).toBeFocused()
})
