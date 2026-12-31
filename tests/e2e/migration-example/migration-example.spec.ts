import type { Page } from '@playwright/test'
import { disableAnimations, expect, test } from '../../../internal/testing/src/playwright/index'

// R05 1.x → 2.0 迁移参考应用 e2e：表单校验失败与修正保存、Table 浅层响应式更新、
// 成员抽屉与确认弹窗、模拟保存/移除失败与重试、宿主化消息、迁移对照区块、
// 明暗主题持久化与四档视口（1440/1280/768/390）无横向溢出。
// 应用 dev server 由 Playwright webServer 启动（FIT_MIGRATION_PORT，默认 5153）。

const APP_URL = 'http://localhost:' + (process.env.FIT_MIGRATION_TEST_PORT ?? 5153)

test.use({ baseURL: APP_URL })

function rows(page: Page) {
  return page.locator('[data-testid="mig-team-table"] .fit-table__row')
}

function messages(page: Page, text: string) {
  return page.locator('.fit-message', { hasText: text })
}

async function openApp(page: Page, theme: 'light' | 'dark' = 'light'): Promise<void> {
  await page.goto(`/?theme=${theme}`)
  await expect(page.locator('[data-testid="mig-app"]')).toBeVisible()
  await expect(page.locator('[data-testid="mig-member-count"]')).toHaveText('共 6 位成员')
  await expect(rows(page)).toHaveCount(6)
}

async function pickSelect(page: Page, testId: string, optionName: string): Promise<void> {
  await page.locator(`[data-testid="${testId}"]`).click()
  const dropdown = page.locator('.fit-select__dropdown:visible')
  await expect(dropdown).toBeVisible()
  await dropdown.getByRole('option', { name: optionName, exact: true }).click()
  await expect(dropdown).toBeHidden()
}

async function toggleCheckbox(page: Page, label: string): Promise<void> {
  await page
    .locator('[data-testid="mig-permissions"] label.fit-checkbox', { hasText: label })
    .click()
}

async function pageOverflow(page: Page): Promise<number> {
  return page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
}

test('完整迁移流程：校验失败 → 修正保存 → 浅层更新表格 → 抽屉 → 确认移除 → 迁移对照', async ({
  page,
}) => {
  test.setTimeout(60_000)
  await openApp(page)
  await expect(page.locator('[data-testid="mig-members-revision"]')).toHaveText('数据修订 #0')
  await expect(page.locator('[data-testid="mig-profile-name"]')).toHaveText('陈墨')

  // 1) 校验失败：清空姓名、填非法邮箱/手机号后保存
  const nameInput = page.locator('[data-testid="mig-name"] input')
  const emailInput = page.locator('[data-testid="mig-email"] input')
  const phoneInput = page.locator('[data-testid="mig-phone"] input')
  await nameInput.fill('')
  await emailInput.fill('bad-email')
  await phoneInput.fill('123')
  await page.click('[data-testid="mig-save"]')

  const errors = page.locator('.fit-form-item__error')
  await expect(errors.filter({ hasText: '请输入姓名' })).toBeVisible()
  await expect(errors.filter({ hasText: '请输入有效的邮箱地址' })).toBeVisible()
  await expect(errors.filter({ hasText: '请输入 11 位手机号' })).toBeVisible()
  await expect(messages(page, '表单校验未通过，请检查标红字段')).toBeVisible()
  await expect(page.locator('[data-testid="mig-stats-validation-failures"]')).toHaveText('1')
  await expect(page.locator('[data-testid="mig-stats-saves"]')).toHaveText('0')
  await expect(rows(page).first()).toContainText('陈墨')
  await expect(page.locator('[data-testid="mig-members-revision"]')).toHaveText('数据修订 #0')

  // 2) 修正表单：输入、下拉、权限复选、开关、简介
  await nameInput.fill('林晓')
  await emailInput.fill('lin.xiao@fitui.example.com')
  await phoneInput.fill('13800138000')
  await expect(errors).toHaveCount(0)
  await pickSelect(page, 'mig-department', '产品部')
  await pickSelect(page, 'mig-role', '编辑者')
  await toggleCheckbox(page, '数据导出')
  await page.locator('[data-testid="mig-notifications"]').click()
  await expect(page.locator('.mig-switch-row__text')).toHaveText('已关闭通知')
  await page.locator('[data-testid="mig-bio"] textarea').fill('负责产品权限与迁移文档。')

  // 3) 保存：加载态 → 成功消息 → 资料与表格浅层替换（修订号 +1）
  await page.click('[data-testid="mig-save"]')
  await expect(page.locator('[data-testid="mig-save"]')).toHaveAttribute('aria-busy', 'true')
  await expect(messages(page, '已保存「林晓」的资料与权限')).toBeVisible()
  await expect(page.locator('[data-testid="mig-save"]')).not.toHaveAttribute('aria-busy', 'true')
  await expect(page.locator('[data-testid="mig-stats-saves"]')).toHaveText('1')
  await expect(page.locator('[data-testid="mig-profile-name"]')).toHaveText('林晓')
  await expect(page.locator('[data-testid="mig-profile-updated"]')).toContainText('最近保存：')
  await expect(page.locator('[data-testid="mig-members-revision"]')).toHaveText('数据修订 #1')
  await expect(page.locator('[data-testid="mig-member-count"]')).toHaveText('共 6 位成员')
  const firstRow = rows(page).first()
  await expect(firstRow).toContainText('林晓')
  await expect(firstRow).toContainText('lin.xiao@fitui.example.com')
  await expect(firstRow).toContainText('产品部')
  await expect(page.locator('[data-testid="mig-role-m-001"]')).toHaveText('编辑者')
  await expect(page.locator('[data-testid="mig-permissions-m-001"]')).toHaveText(
    '用户管理、内容审核、数据导出',
  )
  await expect(page.locator('[data-testid="mig-status-m-001"]')).toHaveText('已启用')

  // 4) 打开成员抽屉并取消确认弹窗
  await page.click('[data-testid="mig-view-m-002"]')
  await expect(page.locator('[data-testid="mig-member-drawer"]')).toBeVisible()
  await expect(page.locator('.fit-drawer__title')).toHaveText('成员详情 · 苏晴')
  await expect(page.locator('[data-testid="mig-member-email"]')).toHaveText(
    'su.qing@fitui.example.com',
  )
  await expect(page.locator('[data-testid="mig-member-phone"]')).toHaveText('13900139002')
  await expect(page.locator('[data-testid="mig-member-department"]')).toHaveText('产品部')
  await expect(page.locator('[data-testid="mig-member-role"]')).toHaveText('编辑者')
  await expect(page.locator('[data-testid="mig-member-status"]')).toHaveText('已启用')
  await expect(page.locator('[data-testid="mig-member-permissions"]')).toHaveText(
    '内容审核、数据导出',
  )
  await expect(page.locator('[data-testid="mig-member-bio"]')).toHaveText(
    '负责产品需求与版本规划。',
  )

  await page.click('[data-testid="mig-remove-member"]')
  await expect(page.locator('[data-testid="mig-confirm-text"]')).toBeVisible()
  await expect(page.locator('[data-testid="mig-confirm-text"]')).toContainText(
    '将移除成员「苏晴」及其权限配置',
  )
  await page.click('[data-testid="mig-confirm-cancel"]')
  await expect(page.locator('[data-testid="mig-confirm-text"]')).toBeHidden()
  await expect(page.locator('[data-testid="mig-member-drawer"]')).toBeVisible()

  // 5) 确认移除：浅层替换成员数组（修订号 +1），关闭抽屉并提示消息
  await page.click('[data-testid="mig-remove-member"]')
  await page.click('[data-testid="mig-confirm-ok"]')
  await expect(page.locator('[data-testid="mig-member-drawer"]')).toHaveCount(0)
  await expect(page.locator('[data-testid="mig-member-count"]')).toHaveText('共 5 位成员')
  await expect(rows(page)).toHaveCount(5)
  await expect(page.locator('[data-testid="mig-view-m-002"]')).toHaveCount(0)
  await expect(page.locator('[data-testid="mig-members-revision"]')).toHaveText('数据修订 #2')
  await expect(page.locator('[data-testid="mig-stats-removals"]')).toHaveText('1')
  await expect(messages(page, '已移除成员「苏晴」')).toBeVisible()

  // 6) 迁移对照区块可见且内容完整
  const compare = page.locator('[data-testid="mig-compare"]')
  await compare.scrollIntoViewIfNeeded()
  await expect(compare).toBeVisible()
  await expect(compare.getByRole('heading', { name: '迁移对照：1.x → 2.0' })).toBeVisible()
  await expect(page.locator('[data-testid="mig-compare-count"]')).toHaveText('共 8 项对照')
  await expect(page.locator('[data-testid^="mig-item-"]')).toHaveCount(8)
  await expect(page.locator('[data-testid="mig-old-vapor-entry"]')).toContainText('createApp(')
  await expect(page.locator('[data-testid="mig-new-vapor-entry"]')).toContainText('createVaporApp(')
  await expect(page.locator('[data-testid="mig-old-prefix-import"]')).toContainText('FButton')
  await expect(page.locator('[data-testid="mig-new-prefix-import"]')).toContainText(
    "from '@geniusmanyxh/fit-ui/button'",
  )
  await expect(page.locator('[data-testid="mig-old-table-shallow"]')).toContainText('#cell')
  await expect(page.locator('[data-testid="mig-new-table-shallow"]')).toContainText('#default')
  await expect(page.locator('[data-testid="mig-changes-table-shallow"]')).toContainText(
    '整体替换数组引用',
  )
  await expect(page.locator('[data-testid="mig-old-overlay-message"]')).toContainText('FModal')
  await expect(page.locator('[data-testid="mig-new-overlay-message"]')).toContainText(
    'v-model:open',
  )
  await expect(page.locator('[data-testid="mig-new-overlay-message"]')).toContainText(
    'FitMessageHost',
  )
  await expect(page.locator('[data-testid="mig-changes-theme-provider"]')).toContainText(
    '[data-fit-theme]',
  )
  await expect(page.locator('[data-testid="mig-style-subpath-auto-import"]')).toContainText(
    '@geniusmanyxh/fit-ui/vite',
  )
  await expect(page.locator('[data-testid="mig-style-root-style"]')).toContainText(
    '@geniusmanyxh/fit-ui/style',
  )
  await expect(page.locator('[data-testid="mig-style-theme-tokens"]')).toContainText(
    '@geniusmanyxh/fit-ui/theme',
  )
  await expect(page.locator('.mig-style-card')).toHaveCount(3)
})

test('模拟保存失败与重试：错误提示、一次性开关复位、成功覆盖错误态', async ({ page }) => {
  test.setTimeout(60_000)
  await openApp(page)
  const failSwitch = page.locator('[data-testid="mig-sim-fail-save"]')
  await failSwitch.click()
  await expect(failSwitch).toHaveAttribute('aria-checked', 'true')

  await page.click('[data-testid="mig-save"]')
  await expect(page.locator('[data-testid="mig-save"]')).toHaveAttribute('aria-busy', 'true')
  await expect(page.locator('[data-testid="mig-save-error"]')).toBeVisible()
  await expect(page.locator('[data-testid="mig-save-error"]')).toContainText('保存失败（模拟）')
  await expect(messages(page, '保存失败：保存失败（模拟）')).toBeVisible()
  await expect(page.locator('[data-testid="mig-save"]')).not.toHaveAttribute('aria-busy', 'true')
  await expect(failSwitch).toHaveAttribute('aria-checked', 'false')
  await expect(page.locator('[data-testid="mig-stats-save-failures"]')).toHaveText('1')
  await expect(page.locator('[data-testid="mig-stats-saves"]')).toHaveText('0')
  await expect(page.locator('[data-testid="mig-members-revision"]')).toHaveText('数据修订 #0')
  await expect(rows(page).first()).toContainText('陈墨')

  // duration: 0 的消息保留关闭按钮
  const dangerMessage = messages(page, '保存失败：保存失败（模拟）')
  await expect(dangerMessage.locator('.fit-message__close')).toBeVisible()

  await page.click('[data-testid="mig-save"]')
  await expect(messages(page, '已保存「陈墨」的资料与权限')).toBeVisible()
  await expect(page.locator('[data-testid="mig-save-error"]')).toHaveCount(0)
  await expect(page.locator('[data-testid="mig-stats-saves"]')).toHaveText('1')
  await expect(page.locator('[data-testid="mig-stats-save-failures"]')).toHaveText('1')
  await expect(page.locator('[data-testid="mig-members-revision"]')).toHaveText('数据修订 #1')
})

test('模拟移除失败与重试：弹窗内错误提示、成员保留、重试后移除', async ({ page }) => {
  test.setTimeout(60_000)
  await openApp(page)
  await page.locator('[data-testid="mig-sim-fail-remove"]').click()
  await expect(page.locator('[data-testid="mig-sim-fail-remove"]')).toHaveAttribute(
    'aria-checked',
    'true',
  )

  await page.click('[data-testid="mig-view-m-002"]')
  await expect(page.locator('[data-testid="mig-member-drawer"]')).toBeVisible()
  await page.click('[data-testid="mig-remove-member"]')
  await page.click('[data-testid="mig-confirm-ok"]')

  await expect(page.locator('[data-testid="mig-remove-error"]')).toBeVisible()
  await expect(page.locator('[data-testid="mig-remove-error"]')).toContainText(
    '移除成员失败（模拟）',
  )
  await expect(messages(page, '移除失败：移除成员失败（模拟）')).toBeVisible()
  await expect(page.locator('[data-testid="mig-stats-remove-failures"]')).toHaveText('1')
  await expect(page.locator('[data-testid="mig-stats-removals"]')).toHaveText('0')
  await expect(page.locator('[data-testid="mig-members-revision"]')).toHaveText('数据修订 #0')
  await expect(page.locator('[data-testid="mig-member-count"]')).toHaveText('共 6 位成员')
  await expect(page.locator('[data-testid="mig-member-drawer"]')).toBeVisible()
  await expect(page.locator('[data-testid="mig-confirm-text"]')).toBeVisible()
  await expect(page.locator('[data-testid="mig-sim-fail-remove"]')).toHaveAttribute(
    'aria-checked',
    'false',
  )

  await page.click('[data-testid="mig-confirm-ok"]')
  await expect(page.locator('[data-testid="mig-member-drawer"]')).toHaveCount(0)
  await expect(page.locator('[data-testid="mig-member-count"]')).toHaveText('共 5 位成员')
  await expect(page.locator('[data-testid="mig-members-revision"]')).toHaveText('数据修订 #1')
  await expect(page.locator('[data-testid="mig-stats-removals"]')).toHaveText('1')
  await expect(page.locator('[data-testid="mig-stats-remove-failures"]')).toHaveText('1')
  await expect(messages(page, '已移除成员「苏晴」')).toBeVisible()
})

test('亮暗主题切换与持久化，?theme 覆盖存储值', async ({ page }) => {
  await openApp(page, 'light')
  await expect(page.locator('html')).toHaveAttribute('data-fit-theme', 'light')
  await expect(page.locator('[data-testid="mig-theme-state"]')).toHaveText('亮色主题')
  expect(await page.evaluate(() => localStorage.getItem('fit-theme'))).toBe('light')

  await page.click('[data-testid="mig-theme-toggle"]')
  await expect(page.locator('html')).toHaveAttribute('data-fit-theme', 'dark')
  await expect(page.locator('[data-testid="mig-theme-state"]')).toHaveText('暗色主题')
  expect(await page.evaluate(() => localStorage.getItem('fit-theme'))).toBe('dark')

  await page.goto('/')
  await expect(page.locator('[data-testid="mig-app"]')).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-fit-theme', 'dark')
  await expect(page.locator('[data-testid="mig-theme-state"]')).toHaveText('暗色主题')
  await expect(rows(page)).toHaveCount(6)

  await page.click('[data-testid="mig-theme-toggle"]')
  await expect(page.locator('html')).toHaveAttribute('data-fit-theme', 'light')
  await expect(page.locator('[data-testid="mig-theme-state"]')).toHaveText('亮色主题')
  expect(await page.evaluate(() => localStorage.getItem('fit-theme'))).toBe('light')

  await page.goto('/?theme=dark')
  await expect(page.locator('[data-testid="mig-app"]')).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-fit-theme', 'dark')
  await expect(page.locator('[data-testid="mig-theme-state"]')).toHaveText('暗色主题')
  await page.goto('/?theme=light')
  await expect(page.locator('[data-testid="mig-app"]')).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-fit-theme', 'light')
})

test('当前视口无横向溢出，代码块/表格内部滚动，抽屉与弹窗适配视口', async ({ page }) => {
  test.setTimeout(60_000)
  await openApp(page)
  await disableAnimations(page)
  expect(await pageOverflow(page)).toBeLessThanOrEqual(1)

  // 迁移对照代码块与表格容器内部滚动，不撑开页面
  const compare = page.locator('[data-testid="mig-compare"]')
  await compare.scrollIntoViewIfNeeded()
  const codeOverflow = await page
    .locator('[data-testid="mig-compare"] pre.mig-code')
    .first()
    .evaluate((el) => getComputedStyle(el).overflowX)
  expect(codeOverflow).toBe('auto')
  const tableOverflow = await page
    .locator('[data-testid="mig-team-table"]')
    .evaluate((el) => getComputedStyle(el).overflowX)
  expect(tableOverflow).toBe('auto')
  expect(await pageOverflow(page)).toBeLessThanOrEqual(1)

  // 抽屉适配当前视口
  const viewport = page.viewportSize()
  const viewportWidth = viewport?.width ?? 0
  await page.click('[data-testid="mig-view-m-002"]')
  await expect(page.locator('[data-testid="mig-member-drawer"]')).toBeVisible()
  await expect
    .poll(async () => {
      const box = await page.locator('.fit-drawer__panel').boundingBox()
      return box ? Math.round(box.x) : Number.NEGATIVE_INFINITY
    })
    .toBeGreaterThanOrEqual(0)
  const drawerBox = await page.locator('.fit-drawer__panel').boundingBox()
  expect(drawerBox).not.toBeNull()
  expect(Math.round(drawerBox!.x + drawerBox!.width)).toBeLessThanOrEqual(viewportWidth + 1)
  expect(await pageOverflow(page)).toBeLessThanOrEqual(1)

  // 确认弹窗适配当前视口
  await page.click('[data-testid="mig-remove-member"]')
  await expect(page.locator('[data-testid="mig-confirm-text"]')).toBeVisible()
  const dialogBox = await page.locator('.fit-dialog__panel').boundingBox()
  expect(dialogBox).not.toBeNull()
  expect(dialogBox!.x).toBeGreaterThanOrEqual(0)
  expect(Math.round(dialogBox!.x + dialogBox!.width)).toBeLessThanOrEqual(viewportWidth + 1)
  expect(await pageOverflow(page)).toBeLessThanOrEqual(1)
  await page.click('[data-testid="mig-confirm-cancel"]')
  await expect(page.locator('[data-testid="mig-confirm-text"]')).toBeHidden()
  await page.click('[data-testid="mig-drawer-close"]')
  await expect(page.locator('[data-testid="mig-member-drawer"]')).toHaveCount(0)
})

test('模拟延迟可切换并展示保存加载态', async ({ page }) => {
  test.setTimeout(60_000)
  await openApp(page)
  await pickSelect(page, 'mig-sim-delay', '600 ms（慢）')
  await page.click('[data-testid="mig-save"]')
  await expect(page.locator('[data-testid="mig-save"]')).toHaveAttribute('aria-busy', 'true')
  await expect(page.locator('[data-testid="mig-stats-saves"]')).toHaveText('0')
  await expect(messages(page, '已保存「陈墨」的资料与权限')).toBeVisible({ timeout: 5000 })
  await expect(page.locator('[data-testid="mig-save"]')).not.toHaveAttribute('aria-busy', 'true')
  await expect(page.locator('[data-testid="mig-stats-saves"]')).toHaveText('1')
  await expect(page.locator('[data-testid="mig-activity-item"]').first()).toContainText(
    '资料与权限已保存',
  )
})
