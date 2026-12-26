import { expect, test } from '../../../internal/testing/src/playwright/index'

// C10 导航类组件 e2e：打 playground 独立演示页（/demo/core/<组件>/<示例>）。
// 覆盖 Tabs 键盘切换/懒渲染/编辑态、Menu 子菜单/折叠/hover/键盘导航、
// Breadcrumb 链接/分隔符/路由注入，以及画廊分片静态展示与暗色切换。

test('Tabs：双模式渲染、默认激活首个、禁用与点击切换', async ({ page }) => {
  await page.goto('/demo/core/tabs/basic?theme=light')
  const data = page.getByTestId('tabs-basic')
  await expect(data.getByRole('tablist')).toBeVisible()
  await expect(data.getByRole('tab')).toHaveCount(3)
  // 默认激活首个：aria-selected + roving tabindex
  const home = data.getByRole('tab', { name: '首页' })
  await expect(home).toHaveAttribute('aria-selected', 'true')
  await expect(home).toHaveAttribute('tabindex', '0')
  await expect(data.getByRole('tab', { name: '个人中心' })).toHaveAttribute('tabindex', '-1')
  await expect(data.getByRole('tab', { name: '设置' })).toBeDisabled()
  // 点击切换：v-model 状态与面板联动
  await data.getByRole('tab', { name: '个人中心' }).click()
  await expect(page.getByTestId('tabs-basic-state')).toHaveText('profile')
  await expect(data.getByRole('tabpanel').filter({ hasText: '个人中心内容' })).toBeVisible()
  // 禁用标签点击不切换
  await data.getByRole('tab', { name: '设置' }).click({ force: true })
  await expect(page.getByTestId('tabs-basic-state')).toHaveText('profile')
  // 注册模式（FitTabPane）
  const reg = page.getByTestId('tabs-basic-reg')
  await expect(reg.getByRole('tab')).toHaveCount(3)
  await reg.getByRole('tab', { name: '乙' }).click()
  await expect(page.getByTestId('tabs-basic-reg-state')).toHaveText('b')
})

test('Tabs：键盘 Left/Right 循环跳过禁用、Home/End 与焦点跟随', async ({ page }) => {
  await page.goto('/demo/core/tabs/basic?theme=light')
  const data = page.getByTestId('tabs-basic')
  const home = data.getByRole('tab', { name: '首页' })
  const profile = data.getByRole('tab', { name: '个人中心' })
  await home.focus()
  // Right：home → profile（settings 禁用被跳过）
  await home.press('ArrowRight')
  await expect(page.getByTestId('tabs-basic-state')).toHaveText('profile')
  await expect(profile).toBeFocused()
  // Right 循环回 home
  await profile.press('ArrowRight')
  await expect(page.getByTestId('tabs-basic-state')).toHaveText('home')
  await expect(home).toBeFocused()
  // Left 循环到末尾可用标签
  await home.press('ArrowLeft')
  await expect(page.getByTestId('tabs-basic-state')).toHaveText('profile')
  // End / Home
  await profile.press('End')
  await expect(page.getByTestId('tabs-basic-state')).toHaveText('profile')
  await profile.press('Home')
  await expect(page.getByTestId('tabs-basic-state')).toHaveText('home')
  await expect(home).toBeFocused()
})

test('Tabs：注册模式 lazy 首次激活才渲染、之后保持挂载', async ({ page }) => {
  await page.goto('/demo/core/tabs/basic?theme=light')
  const reg = page.getByTestId('tabs-basic-reg')
  // 丙 lazy：初始只有甲/乙两个面板
  await expect(reg.locator('.fit-tabs__pane')).toHaveCount(2)
  await expect(reg.getByRole('tab', { name: '丙' })).not.toHaveAttribute('aria-controls', /.+/)
  await reg.getByRole('tab', { name: '丙' }).click()
  await expect(reg.locator('.fit-tabs__pane')).toHaveCount(3)
  await expect(reg.getByRole('tabpanel').filter({ hasText: '丙内容（懒渲染）' })).toBeVisible()
  // 切回甲：丙面板保持挂载但隐藏（v-show）
  await reg.getByRole('tab', { name: '甲' }).click()
  await expect(reg.locator('.fit-tabs__pane')).toHaveCount(3)
  await expect(reg.getByRole('tabpanel').filter({ hasText: '丙内容（懒渲染）' })).toBeHidden()
})

test('Tabs：card 型与 stretch 等宽', async ({ page }) => {
  await page.goto('/demo/core/tabs/card?theme=light')
  const card = page.getByTestId('tabs-card')
  await expect(card).toHaveClass(/fit-tabs--card/)
  await card.getByRole('tab', { name: '明细' }).click()
  await expect(card.getByRole('tabpanel').filter({ hasText: '明细内容' })).toBeVisible()
  // stretch：三个标签等宽（±1px 容差）
  const widths = await page
    .getByTestId('tabs-card-stretch')
    .locator('.fit-tabs__tab')
    .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().width))
  expect(widths).toHaveLength(3)
  expect(Math.max(...widths) - Math.min(...widths)).toBeLessThanOrEqual(1)
})

test('Tabs：closable/addable 编辑态与 Delete 键移除', async ({ page }) => {
  await page.goto('/demo/core/tabs/features?theme=light')
  const editable = page.getByTestId('tabs-features')
  await expect(page.getByTestId('tabs-features-count')).toHaveText('3')
  // 新增：tab-add → 使用方追加数据并激活
  await editable.getByRole('button', { name: '新增标签页' }).click()
  await expect(page.getByTestId('tabs-features-count')).toHaveText('4')
  await expect(editable.getByRole('tab', { name: '标签4' })).toHaveAttribute(
    'aria-selected',
    'true',
  )
  // Delete 键移除激活的可关闭标签
  await editable.getByRole('tab', { name: '标签4' }).press('Delete')
  await expect(page.getByTestId('tabs-features-count')).toHaveText('3')
  // 点击关闭图标移除（不触发切换）
  await editable.getByRole('tab', { name: '标签一' }).locator('.fit-tabs__close').click()
  await expect(page.getByTestId('tabs-features-count')).toHaveText('2')
})

test('Tabs：数据模式 lazy 与激活后保持挂载', async ({ page }) => {
  await page.goto('/demo/core/tabs/features?theme=light')
  const lazy = page.getByTestId('tabs-features-lazy')
  await expect(lazy.locator('.fit-tabs__pane')).toHaveCount(1)
  await lazy.getByRole('tab', { name: '懒加载' }).click()
  await expect(page.getByTestId('tabs-features-lazy-state')).toHaveText('second')
  await expect(lazy.locator('.fit-tabs__pane')).toHaveCount(2)
  await lazy.getByRole('tab', { name: '即时' }).click()
  await expect(lazy.locator('.fit-tabs__pane')).toHaveCount(2)
  await expect(lazy.getByRole('tabpanel').filter({ hasText: '懒加载面板' })).toBeHidden()
})

test('Menu：子菜单展开/收起、选中跟踪与禁用项', async ({ page }) => {
  await page.goto('/demo/core/menu/basic?theme=light')
  const menu = page.getByTestId('menu-basic')
  const title = menu.getByRole('button', { name: '系统设置' })
  // defaultOpeneds 初始展开
  await expect(title).toHaveAttribute('aria-expanded', 'true')
  await expect(menu.locator('.fit-menu__submenu-list')).toBeVisible()
  // 选中子项：v-model + is-active + aria-current
  await menu.getByRole('button', { name: '基本设置' }).click()
  await expect(page.getByTestId('menu-basic-state')).toHaveText('system-base')
  await expect(menu.getByRole('button', { name: '基本设置' })).toHaveAttribute(
    'aria-current',
    'page',
  )
  // 点击标题收起 / 再展开
  await title.click()
  await expect(title).toHaveAttribute('aria-expanded', 'false')
  await expect(menu.locator('.fit-menu__submenu-list')).toBeHidden()
  await title.click()
  await expect(title).toHaveAttribute('aria-expanded', 'true')
  // 禁用项不可点击
  await expect(menu.getByRole('button', { name: '关于' })).toBeDisabled()
})

test('Menu：键盘 Up/Down 移动、Right/Left 展开收起、Enter 激活', async ({ page }) => {
  await page.goto('/demo/core/menu/basic?theme=light')
  const menu = page.getByTestId('menu-basic')
  const home = menu.getByRole('button', { name: '首页' })
  const users = menu.getByRole('button', { name: '用户管理' })
  const title = menu.getByRole('button', { name: '系统设置' })
  const base = menu.getByRole('button', { name: '基本设置' })
  await home.focus()
  await home.press('ArrowDown')
  await expect(users).toBeFocused()
  await users.press('ArrowDown')
  await expect(title).toBeFocused()
  // Left 收起已展开子菜单；Right 再展开
  await title.press('ArrowLeft')
  await expect(title).toHaveAttribute('aria-expanded', 'false')
  await title.press('ArrowRight')
  await expect(title).toHaveAttribute('aria-expanded', 'true')
  // Down 进入子项，Enter 激活
  await title.press('ArrowDown')
  await expect(base).toBeFocused()
  await base.press('Enter')
  await expect(page.getByTestId('menu-basic-state')).toHaveText('system-base')
  // 子项 Left：收起父级并聚焦父标题
  await base.press('ArrowLeft')
  await expect(title).toBeFocused()
  await expect(title).toHaveAttribute('aria-expanded', 'false')
  // Home 回首项
  await title.press('Home')
  await expect(home).toBeFocused()
})

test('Menu：horizontal 下拉子菜单与 hover 触发', async ({ page }) => {
  await page.goto('/demo/core/menu/horizontal?theme=light')
  const click = page.getByTestId('menu-horizontal')
  await expect(click).toHaveClass(/fit-menu--horizontal/)
  const docs = click.getByRole('button', { name: '文档' })
  await docs.click()
  await expect(click.locator('.fit-menu__submenu-list')).toBeVisible()
  await click.getByRole('button', { name: 'API' }).click()
  await expect(page.getByTestId('menu-horizontal-state')).toHaveText('docs-api')
  // hover 模式：移入展开、移出 300ms 延迟收起
  const hover = page.getByTestId('menu-horizontal-hover')
  const hoverDocs = hover.getByRole('button', { name: '文档' })
  await hoverDocs.hover()
  await expect(hover.locator('.fit-menu__submenu-list')).toBeVisible()
  await hover.getByRole('button', { name: '首页' }).hover()
  await expect(hover.locator('.fit-menu__submenu-list')).toBeHidden({ timeout: 2000 })
})

test('Menu：collapse 折叠仅图标 + title 提示、子级隐藏', async ({ page }) => {
  await page.goto('/demo/core/menu/collapse?theme=light')
  const menu = page.getByTestId('menu-collapse')
  await expect(menu).not.toHaveClass(/is-collapsed/)
  await page.getByTestId('menu-collapse-toggle').click()
  await expect(menu).toHaveClass(/is-collapsed/)
  // 折叠态：原生 title 提示、文字隐藏、子菜单内容整体隐藏
  await expect(menu.getByRole('button', { name: '首页' })).toHaveAttribute('title', '首页')
  await expect(menu.locator('.fit-menu__label').first()).toBeHidden()
  await menu.getByRole('button', { name: '系统设置' }).click()
  await expect(menu.locator('.fit-menu__submenu-list')).toBeHidden()
  // 还原展开：折叠态点击不记录展开意图（不 emit open），列表保持收起，需再次点击才展开
  await page.getByTestId('menu-collapse-toggle').click()
  await expect(menu).not.toHaveClass(/is-collapsed/)
  await expect(menu.locator('.fit-menu__submenu-list')).toBeHidden()
  await menu.getByRole('button', { name: '系统设置' }).click()
  await expect(menu.locator('.fit-menu__submenu-list')).toBeVisible()
})

test('Breadcrumb：nav/ol 语义、链接 href、末项 aria-current 与点击事件', async ({ page }) => {
  await page.goto('/demo/core/breadcrumb/basic?theme=light')
  const bc = page.getByTestId('breadcrumb-basic')
  await expect(bc).toHaveAttribute('aria-label', '面包屑')
  await expect(bc.locator('ol')).toBeVisible()
  await expect(bc.locator('.fit-breadcrumb__item')).toHaveCount(3)
  await expect(bc.getByRole('link', { name: '首页' })).toHaveAttribute('href', '/')
  await expect(bc.getByRole('link', { name: '用户管理' })).toHaveAttribute('href', '/users')
  await expect(bc.locator('.fit-breadcrumb__text')).toHaveAttribute('aria-current', 'page')
  await expect(bc.locator('.fit-breadcrumb__separator')).toHaveCount(2)
  await expect(bc.locator('.fit-breadcrumb__separator').first()).toHaveText('/')
  // 点击末项（纯文本）触发 click(item, index)
  await bc.locator('.fit-breadcrumb__text').click()
  await expect(page.getByTestId('breadcrumb-basic-state')).toHaveText('用户列表')
  // 注册模式：FitBreadcrumbItem href 链接
  const reg = page.getByTestId('breadcrumb-basic-reg')
  await expect(reg.getByRole('link', { name: '用户管理' })).toHaveAttribute('href', '/users')
})

test('Breadcrumb：separator prop/插槽与 router 注入导航', async ({ page }) => {
  await page.goto('/demo/core/breadcrumb/custom?theme=light')
  const custom = page.getByTestId('breadcrumb-custom')
  await expect(custom.locator('.fit-breadcrumb__separator').first()).toHaveText('>')
  const slot = page.getByTestId('breadcrumb-custom-slot')
  await expect(slot.locator('.bc-sep-arrow')).toHaveCount(2)
  await expect(slot.locator('.bc-sep-arrow').first()).toHaveText('→')
  // router 注入：对象 to 点击走 push/replace，阻止默认跳转
  const routed = page.getByTestId('breadcrumb-custom-router')
  const url = page.url()
  await routed.getByRole('link', { name: '首页' }).click()
  await expect(page.getByTestId('breadcrumb-custom-router-state')).toHaveText('/')
  await routed.getByRole('link', { name: '指南' }).click()
  await expect(page.getByTestId('breadcrumb-custom-router-state')).toHaveText('/guide')
  expect(page.url()).toBe(url)
})

// 画廊侧静态展示态（baseURL 覆盖为 component-gallery 宿主）。
test.describe('画廊 C10 分片', () => {
  test.use({ baseURL: 'http://localhost:' + (process.env.FIT_GALLERY_TEST_PORT ?? 5310) })

  test('Tabs 类型 × Menu 方向/折叠 × Breadcrumb 静态展示、暗色切换', async ({ page }) => {
    await page.goto('/?theme=light')
    const section = page.getByTestId('gallery-c10')
    await expect(section).toBeVisible()
    await expect(section.locator('.fit-tabs')).toHaveCount(3)
    await expect(page.getByTestId('gallery-tabs-line')).toHaveClass(/fit-tabs--line/)
    await expect(page.getByTestId('gallery-tabs-card')).toHaveClass(/fit-tabs--card/)
    await expect(page.getByTestId('gallery-tabs-line').getByRole('tab')).toHaveCount(3)
    await expect(page.getByTestId('gallery-menu-vertical').locator('.fit-menu__item')).toHaveCount(
      6,
    )
    await expect(page.getByTestId('gallery-menu-horizontal')).toHaveClass(/fit-menu--horizontal/)
    await expect(page.getByTestId('gallery-menu-collapsed')).toHaveClass(/is-collapsed/)
    await expect(
      page.getByTestId('gallery-breadcrumb-default').locator('.fit-breadcrumb__separator').first(),
    ).toHaveText('/')
    await expect(
      page.getByTestId('gallery-breadcrumb-custom').locator('.fit-breadcrumb__separator').first(),
    ).toHaveText('>')
    // 主题切换传导到分片内组件（data-fit-theme 由画廊外壳驱动）
    await page.getByTestId('gallery-theme-toggle').click()
    await expect(page.locator('.fit-gallery')).toHaveAttribute('data-fit-theme', 'dark')
    await expect(page.getByTestId('gallery-tabs-line')).toBeVisible()
  })
})
