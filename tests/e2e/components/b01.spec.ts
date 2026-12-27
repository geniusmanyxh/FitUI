import { expect, test } from '../../../internal/testing/src/playwright/index'

// B01 FitDatePicker e2e：打 playground 独立演示页（/demo/core/date-picker/<示例>）。
// 覆盖打开/选择/键盘/清空/禁用日期/快捷选择/v-model:open/明暗主题/移动端适配。

async function localToday(page: import('@playwright/test').Page): Promise<string> {
  return page.evaluate(() => {
    const date = new Date()
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  })
}

test('DatePicker：点击打开、选择日期、关闭并回显', async ({ page }) => {
  await page.goto('/demo/core/date-picker/basic?theme=light')
  const picker = page.getByTestId('date-picker-basic')
  const trigger = picker.locator('.fit-date-picker__trigger')
  await expect(trigger).toHaveAttribute('aria-expanded', 'false')
  await expect(trigger).toContainText('2026-12-28')
  await trigger.click()
  await expect(trigger).toHaveAttribute('aria-expanded', 'true')
  const panel = page.locator('.fit-date-picker__panel:visible')
  await expect(panel).toBeVisible()
  await expect(panel).toHaveAttribute('role', 'dialog')
  await expect(panel).toHaveAttribute('aria-label', '选择日期')
  await expect(panel.locator('.fit-date-picker__month')).toHaveText('2026年12月')
  await expect(panel.locator('.fit-date-picker__day')).toHaveCount(42)
  const selectedCell = panel.locator('td[aria-selected="true"]')
  await expect(selectedCell).toHaveCount(1)
  await expect(selectedCell.locator('.fit-date-picker__day')).toHaveAttribute(
    'data-date',
    '2026-12-28',
  )
  await panel.locator('.fit-date-picker__day[data-date="2026-12-18"]').click()
  await expect(page.getByTestId('date-picker-basic-state')).toHaveText('2026-12-18')
  await expect(trigger).toContainText('2026-12-18')
  await expect(trigger).toHaveAttribute('aria-expanded', 'false')
  await expect(panel).toBeHidden()
  // 空值选择器：占位文本与 Escape 关闭
  const empty = page.getByTestId('date-picker-empty')
  await expect(empty.locator('.fit-date-picker__value')).toHaveText('请选择日期')
  await empty.locator('.fit-date-picker__trigger').click()
  await expect(page.locator('.fit-date-picker__panel:visible')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('.fit-date-picker__panel:visible')).toHaveCount(0)
})

test('DatePicker：键盘导航（方向键/PageUp/PageDown/Home/End/Enter/Escape）与焦点还原', async ({
  page,
}) => {
  await page.goto('/demo/core/date-picker/basic?theme=light')
  const picker = page.getByTestId('date-picker-basic')
  const trigger = picker.locator('.fit-date-picker__trigger')
  await trigger.focus()
  await page.keyboard.press('ArrowDown')
  await expect(trigger).toHaveAttribute('aria-expanded', 'true')
  const panel = page.locator('.fit-date-picker__panel:visible')
  await expect(panel).toBeVisible()
  const active = panel.locator('.fit-date-picker__day[tabindex="0"]')
  await expect(active).toHaveAttribute('data-date', '2026-12-28')
  await expect(active).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect(active).toHaveAttribute('data-date', '2026-12-29')
  await expect(active).toBeFocused()
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('ArrowDown')
  await expect(active).toHaveAttribute('data-date', '2027-01-04')
  await expect(panel.locator('.fit-date-picker__month')).toHaveText('2027年1月')
  await page.keyboard.press('PageUp')
  await expect(panel.locator('.fit-date-picker__month')).toHaveText('2026年12月')
  await expect(active).toHaveAttribute('data-date', '2026-12-04')
  await page.keyboard.press('Home')
  await expect(active).toHaveAttribute('data-date', '2026-11-30')
  await expect(panel.locator('.fit-date-picker__month')).toHaveText('2026年11月')
  await page.keyboard.press('End')
  await expect(active).toHaveAttribute('data-date', '2026-12-06')
  await page.keyboard.press('PageDown')
  await expect(panel.locator('.fit-date-picker__month')).toHaveText('2027年1月')
  await page.keyboard.press('Shift+PageUp')
  await expect(panel.locator('.fit-date-picker__month')).toHaveText('2026年1月')
  await page.keyboard.press('Shift+PageDown')
  await expect(panel.locator('.fit-date-picker__month')).toHaveText('2027年1月')
  const activeDate = await active.getAttribute('data-date')
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('date-picker-basic-state')).toHaveText(activeDate ?? '')
  await expect(trigger).toHaveAttribute('aria-expanded', 'false')
  await expect(trigger).toBeFocused()
  // Escape 关闭并还原焦点
  await trigger.focus()
  await page.keyboard.press('Enter')
  await expect(panel).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(trigger).toHaveAttribute('aria-expanded', 'false')
  await expect(trigger).toBeFocused()
})

test('DatePicker：清空、快捷选择与 v-model:open 受控', async ({ page }) => {
  await page.goto('/demo/core/date-picker/features?theme=light')
  const clearable = page.getByTestId('date-picker-clearable')
  const clearTrigger = clearable.locator('.fit-date-picker__trigger')
  await expect(clearTrigger).toContainText('2026-12-28')
  await clearable.hover()
  const clearBtn = clearable.getByRole('button', { name: '清空', exact: true })
  await expect(clearBtn).toBeVisible()
  await clearBtn.click()
  await expect(page.getByTestId('date-picker-clearable-state')).toHaveText('空')
  await expect(clearTrigger).toContainText('请选择日期')
  // 快捷选择：今天
  const presets = page.getByTestId('date-picker-presets')
  await presets.locator('.fit-date-picker__trigger').click()
  const panel = page.locator('.fit-date-picker__panel:visible')
  await expect(panel.locator('.fit-date-picker__preset')).toHaveCount(3)
  const today = await localToday(page)
  await panel.getByRole('button', { name: '今天' }).click()
  await expect(page.getByTestId('date-picker-presets-state')).toHaveText(today)
  await expect(panel).toBeHidden()
  // v-model:open 受控
  const controlled = page.getByTestId('date-picker-controlled')
  await expect(page.getByTestId('date-picker-open-state')).toHaveText('关')
  await controlled.locator('.fit-date-picker__trigger').click()
  await expect(page.getByTestId('date-picker-open-state')).toHaveText('开')
  await expect(page.locator('.fit-date-picker__panel:visible')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByTestId('date-picker-open-state')).toHaveText('关')
})

test('DatePicker：禁用日期与 min/max 边界不可选', async ({ page }) => {
  await page.goto('/demo/core/date-picker/features?theme=light')
  const picker = page.getByTestId('date-picker-disabled')
  await picker.locator('.fit-date-picker__trigger').click()
  const panel = page.locator('.fit-date-picker__panel:visible')
  await expect(panel.locator('.fit-date-picker__month')).toHaveText('2026年12月')
  const disabledDay = panel.locator('.fit-date-picker__day[data-date="2026-12-25"]')
  await expect(disabledDay).toHaveAttribute('aria-disabled', 'true')
  await expect(disabledDay).toHaveClass(/is-disabled/)
  await disabledDay.click({ force: true })
  await expect(page.getByTestId('date-picker-disabled-state')).toHaveText('2026-12-15')
  await expect(panel).toBeVisible()
  await expect(panel.locator('.fit-date-picker__day[data-date="2026-11-30"]')).toHaveAttribute(
    'aria-disabled',
    'true',
  )
  await expect(panel.locator('.fit-date-picker__day[data-date="2027-01-01"]')).toHaveAttribute(
    'aria-disabled',
    'true',
  )
  await panel.locator('.fit-date-picker__day[data-date="2026-12-18"]').click()
  await expect(page.getByTestId('date-picker-disabled-state')).toHaveText('2026-12-18')
  await expect(panel).toBeHidden()
})

test('DatePicker：状态类与表单校验联动', async ({ page }) => {
  await page.goto('/demo/core/date-picker/states?theme=light')
  await expect(page.getByTestId('date-picker-sm')).toHaveClass(/fit-date-picker--sm/)
  await expect(page.getByTestId('date-picker-md')).toHaveClass(/fit-date-picker--md/)
  await expect(page.getByTestId('date-picker-lg')).toHaveClass(/fit-date-picker--lg/)
  await expect(
    page.getByTestId('date-picker-disabled').locator('.fit-date-picker__trigger'),
  ).toBeDisabled()
  const readonly = page.getByTestId('date-picker-readonly')
  await expect(readonly).toHaveClass(/is-readonly/)
  await readonly.locator('.fit-date-picker__trigger').click()
  await expect(page.locator('.fit-date-picker__panel:visible')).toHaveCount(0)
  await expect(page.getByTestId('date-picker-error')).toHaveClass(/is-error/)
  await expect(
    page.getByTestId('date-picker-error').locator('.fit-date-picker__trigger'),
  ).toHaveAttribute('aria-invalid', 'true')
  await page.getByTestId('date-picker-form-validate').click()
  await expect(page.locator('.fit-form-item__error')).toHaveText('请选择日期')
  await expect(page.getByTestId('date-picker-form-result')).toHaveText('false')
  const formPicker = page.getByTestId('date-picker-form-date')
  await formPicker.locator('.fit-date-picker__trigger').click()
  const panel = page.locator('.fit-date-picker__panel:visible')
  const today = await localToday(page)
  await panel.locator(`.fit-date-picker__day[data-date="${today}"]`).click()
  await expect(page.locator('.fit-form-item__error')).toHaveCount(0)
  await expect(formPicker.locator('.fit-date-picker__trigger')).toContainText(today)
  await expect(
    page.getByTestId('date-picker-form-disabled-date').locator('.fit-date-picker__trigger'),
  ).toBeDisabled()
})

test('DatePicker：暗色主题浮层继承 data-fit-theme 与真实配色切换', async ({ page }) => {
  await page.goto('/demo/core/date-picker/basic?theme=dark')
  await page.getByTestId('date-picker-basic').locator('.fit-date-picker__trigger').click()
  const darkPanel = page.locator('.fit-date-picker__panel:visible')
  await expect(darkPanel).toBeVisible()
  await expect(darkPanel).toHaveAttribute('data-fit-theme', 'dark')
  const darkBg = await darkPanel.evaluate((el) => getComputedStyle(el).backgroundColor)
  await page.goto('/demo/core/date-picker/basic?theme=light')
  await page.getByTestId('date-picker-basic').locator('.fit-date-picker__trigger').click()
  const lightPanel = page.locator('.fit-date-picker__panel:visible')
  await expect(lightPanel).toHaveAttribute('data-fit-theme', 'light')
  const lightBg = await lightPanel.evaluate((el) => getComputedStyle(el).backgroundColor)
  expect(darkBg).not.toBe(lightBg)
})

test('DatePicker：浮层不超出视口且日期格满足触控尺寸', async ({ page }) => {
  await page.goto('/demo/core/date-picker/basic?theme=light')
  await page.getByTestId('date-picker-basic').locator('.fit-date-picker__trigger').click()
  const panel = page.locator('.fit-date-picker__panel:visible')
  await expect(panel).toBeVisible()
  const box = await panel.boundingBox()
  const viewport = page.viewportSize()!
  expect(box).not.toBeNull()
  expect(box!.x).toBeGreaterThanOrEqual(0)
  expect(box!.x + box!.width).toBeLessThanOrEqual(viewport.width)
  const dayBox = await panel.locator('.fit-date-picker__day').first().boundingBox()
  expect(dayBox!.width).toBeGreaterThanOrEqual(24)
  expect(dayBox!.height).toBeGreaterThanOrEqual(24)
  const navBox = await panel.locator('.fit-date-picker__nav').first().boundingBox()
  expect(navBox!.width).toBeGreaterThanOrEqual(24)
  expect(navBox!.height).toBeGreaterThanOrEqual(24)
})

test('DatePicker：外部点击关闭与 Tab 焦点圈定', async ({ page }) => {
  await page.goto('/demo/core/date-picker/basic?theme=light')
  const trigger = page.getByTestId('date-picker-basic').locator('.fit-date-picker__trigger')
  await trigger.click()
  const panel = page.locator('.fit-date-picker__panel:visible')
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
