import { expect, test } from '../../../internal/testing/src/playwright/index'

// C07 弹出层三组件 e2e：打 playground 独立演示页（/demo/core/<组件>/<示例>）。
// 覆盖 Tooltip hover/focus/ESC/延迟/禁用/12 方位/贴边 flip（mobile 必测）、
// Popover click/hover/focus/manual/外部点击/ESC 焦点还原/嵌套 z-index+暗色、
// Dropdown click 开合/command/hideOnClick=false/外部点击/ESC/键盘循环导航/Tab/hover/禁用/焦点还原。
// 跨浏览器注意：WebKit 鼠标点击按钮会使按钮失焦（focus→body），焦点还原链断言
// 统一用 focus() + Enter 键盘激活触发按钮，保证打开前 activeElement 恒为触发元素。

test('Tooltip：hover/focus 打开、移出延时关闭、ESC 关闭与 aria-describedby', async ({ page }) => {
  await page.goto('/demo/core/tooltip/basic?theme=light')
  const wrapper = page.getByTestId('tip-basic')
  const tooltip = page.getByRole('tooltip')
  await expect(tooltip).toBeHidden()
  // hover 打开：Teleport 到 body，aria-describedby 关联浮层 id
  await page.getByTestId('tip-basic-trigger').hover()
  await expect(tooltip).toBeVisible()
  await expect(tooltip).toHaveText('这是提示文本')
  expect(await tooltip.evaluate((el) => el.parentElement === document.body)).toBe(true)
  const tipId = await tooltip.getAttribute('id')
  expect(tipId).toBeTruthy()
  await expect(wrapper).toHaveAttribute('aria-describedby', tipId!)
  // 移出后经 hideDelay(200ms) 关闭，aria-describedby 移除
  await page.mouse.move(5, 5)
  await expect(tooltip).toBeHidden()
  await expect(wrapper).not.toHaveAttribute('aria-describedby')
  // focus 也能打开；ESC 经顶层栈关闭
  await page.getByTestId('tip-basic-trigger').focus()
  await expect(tooltip).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(tooltip).toBeHidden()
})

test('Tooltip：delay 延迟显示与 disabled 不弹出', async ({ page }) => {
  await page.goto('/demo/core/tooltip/basic?theme=light')
  const tooltip = page.getByRole('tooltip')
  // delay=500：悬停后未立即显示，等待后显示
  await page.getByTestId('tip-delay-trigger').hover()
  await expect(tooltip).toBeHidden()
  await expect(tooltip).toBeVisible()
  await expect(tooltip).toHaveText('延迟 500ms 显示')
  await page.mouse.move(5, 5)
  await expect(tooltip).toBeHidden()
  // disabled：hover/focus 均不弹出
  await page.getByTestId('tip-disabled-trigger').hover()
  await page.getByTestId('tip-disabled-trigger').focus()
  await expect(tooltip).toBeHidden()
})

test('Tooltip：12 方位 data-placement 标注且浮层不出视口', async ({ page }) => {
  await page.goto('/demo/core/tooltip/placement?theme=light')
  const tooltip = page.getByRole('tooltip')
  const placements = [
    'top-start',
    'top',
    'top-end',
    'left-start',
    'left',
    'left-end',
    'right-start',
    'right',
    'right-end',
    'bottom-start',
    'bottom',
    'bottom-end',
  ] as const
  const viewport = page.viewportSize()!
  for (const p of placements) {
    await page.getByTestId(`tip-pl-${p}-trigger`).hover()
    await expect(tooltip).toBeVisible()
    await expect(tooltip).toHaveText(`方位 ${p}`)
    // 宽视口空间充足不触发 flip，实际方位恒等于请求方位；窄视口只保证不出视口
    if (viewport.width >= 1024) {
      await expect(tooltip).toHaveAttribute('data-placement', p)
    }
    const box = (await tooltip.boundingBox())!
    expect(box.x).toBeGreaterThanOrEqual(-1)
    expect(box.y).toBeGreaterThanOrEqual(-1)
    expect(box.x + box.width).toBeLessThanOrEqual(viewport.width + 1)
    expect(box.y + box.height).toBeLessThanOrEqual(viewport.height + 1)
    await page.mouse.move(5, 5)
    await expect(tooltip).toBeHidden()
  }
})

test('Tooltip：贴边触发器空间不足自动 flip（mobile 必测）', async ({ page }) => {
  await page.goto('/demo/core/tooltip/edge?theme=light')
  const tooltip = page.getByRole('tooltip')
  const cases = [
    ['top', 'bottom'],
    ['bottom', 'top'],
    ['left', 'right'],
  ] as const
  for (const [requested, flipped] of cases) {
    await page.getByTestId(`tip-edge-${requested}-trigger`).hover()
    await expect(tooltip).toBeVisible()
    await expect(tooltip).toHaveAttribute('data-placement', flipped)
    // flip 后仍完整落在视口内
    const box = (await tooltip.boundingBox())!
    const viewport = page.viewportSize()!
    expect(box.x).toBeGreaterThanOrEqual(-1)
    expect(box.y).toBeGreaterThanOrEqual(-1)
    expect(box.x + box.width).toBeLessThanOrEqual(viewport.width + 1)
    expect(box.y + box.height).toBeLessThanOrEqual(viewport.height + 1)
    await page.mouse.move(5, 5)
    await expect(tooltip).toBeHidden()
  }
})

test('Popover：click 开合、role/aria、宽度/箭头、外部点击与 ESC 焦点还原', async ({ page }) => {
  await page.goto('/demo/core/popover/basic?theme=light')
  const trigger = page.getByTestId('pov-basic-trigger')
  const panel = page.locator('.fit-popover:visible')
  await expect(panel).toBeHidden()
  // click 打开：Teleport 到 body，role=dialog + aria-labelledby 关联标题
  await trigger.click()
  await expect(panel).toBeVisible()
  expect(await panel.evaluate((el) => el.parentElement === document.body)).toBe(true)
  const dialog = panel.locator('.fit-popover__content')
  await expect(dialog).toHaveAttribute('role', 'dialog')
  const labelledBy = await dialog.getAttribute('aria-labelledby')
  expect(labelledBy).toBeTruthy()
  await expect(panel.locator(`#${labelledBy}`)).toHaveText('标题')
  await expect(panel.locator('.fit-popover__body')).toHaveText('点击触发的气泡卡片内容')
  await expect(dialog).toHaveAttribute('style', /width: 180px/)
  await expect(panel.locator('.fit-popover__arrow')).toBeVisible()
  // 再点触发器关闭
  await trigger.click()
  await expect(panel).toBeHidden()
  // ESC 关闭后焦点还原触发按钮（focus+Enter 保证跨浏览器焦点链）
  await trigger.focus()
  await page.keyboard.press('Enter')
  await expect(panel).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(panel).toBeHidden()
  await expect(trigger).toBeFocused()
  // 外部点击关闭；disabled 触发器不弹出
  await trigger.click()
  await expect(panel).toBeVisible()
  await page.getByTestId('pov-disabled-trigger').click()
  await expect(panel).toBeHidden()
  // width=260 且无箭头
  await page.getByTestId('pov-wide-trigger').click()
  await expect(panel).toBeVisible()
  await expect(panel.locator('.fit-popover__content')).toHaveAttribute('style', /width: 260px/)
  await expect(panel.locator('.fit-popover__arrow')).toBeHidden()
})

test('Popover：hover 移入浮层不关闭、focus 失焦关闭、manual 仅受 v-model 控制', async ({
  page,
}) => {
  await page.goto('/demo/core/popover/trigger?theme=light')
  const panel = page.locator('.fit-popover:visible')
  // hover 打开，指针移入浮层取消关闭延时
  await page.getByTestId('pov-hover-trigger').hover()
  await expect(panel).toBeVisible()
  await panel.hover()
  await page.waitForTimeout(300)
  await expect(panel).toBeVisible()
  // 移出触发器与浮层后经 hideDelay 关闭
  await page.mouse.move(5, 5)
  await expect(panel).toBeHidden()
  // focus 打开，焦点移走后关闭
  await page.getByTestId('pov-focus-trigger').focus()
  await expect(panel).toBeVisible()
  await page.getByTestId('pov-manual-trigger').focus()
  await expect(panel).toBeHidden()
  // manual：点击触发器不打开，仅外部 v-model 切换
  await page.getByTestId('pov-manual-trigger').click()
  await expect(panel).toBeHidden()
  await page.getByTestId('pov-manual-toggle').click()
  await expect(panel).toBeVisible()
  await page.getByTestId('pov-manual-toggle').click()
  await expect(panel).toBeHidden()
})

test('Popover 嵌套：z-index 递增/暗色继承/ESC 与外部点击仅顶层/焦点还原链', async ({ page }) => {
  await page.goto('/demo/core/popover/nested?theme=light')
  const outerTrigger = page.getByTestId('pov-outer-trigger')
  const innerTrigger = page.getByTestId('pov-inner-trigger')
  const outer = page.locator('.fit-popover:visible').filter({ hasText: '外层内容' })
  const inner = page.locator('.fit-popover:visible').filter({ hasText: '嵌套弹层' })
  await outerTrigger.focus()
  await page.keyboard.press('Enter')
  await expect(outer).toBeVisible()
  await innerTrigger.focus()
  await page.keyboard.press('Enter')
  await expect(inner).toBeVisible()
  // z-index 经 nextZIndex 单调递增（基数 2000）；内层局部 dark Provider 绑到浮层根
  const zOuter = Number(await outer.evaluate((el) => (el as HTMLElement).style.zIndex))
  const zInner = Number(await inner.evaluate((el) => (el as HTMLElement).style.zIndex))
  expect(zOuter).toBeGreaterThan(2000)
  expect(zInner).toBeGreaterThan(zOuter)
  await expect(inner).toHaveAttribute('data-fit-theme', 'dark')
  await expect(outer).not.toHaveAttribute('data-fit-theme', 'dark')
  // ESC 只关最顶层，焦点还原到内层触发器
  await page.keyboard.press('Escape')
  await expect(inner).toBeHidden()
  await expect(outer).toBeVisible()
  await expect(innerTrigger).toBeFocused()
  // 再开内层，外部点击也只关最顶层
  await innerTrigger.focus()
  await page.keyboard.press('Enter')
  await expect(inner).toBeVisible()
  await page.mouse.click(5, 5)
  await expect(inner).toBeHidden()
  await expect(outer).toBeVisible()
  // ESC 关外层，焦点还原到外层触发器
  await page.keyboard.press('Escape')
  await expect(outer).toBeHidden()
  await expect(outerTrigger).toBeFocused()
})

test('Dropdown：click 开合、command 事件、外部点击与键盘打开焦点还原', async ({ page }) => {
  await page.goto('/demo/core/dropdown/basic?theme=light')
  // 触发器即 wrapper（role=button，插槽内容为非交互文本）：点击/聚焦均作用于 wrapper
  const trigger = page.locator('[data-testid="dd-basic"] .fit-dropdown__trigger')
  const triggerWrap = trigger
  const menu = page.locator('.fit-dropdown__menu:visible')
  await expect(triggerWrap).toHaveAttribute('aria-haspopup', 'menu')
  await expect(triggerWrap).toHaveAttribute('aria-expanded', 'false')
  // click 打开：Teleport 到 body，aria-controls 关联菜单 id
  await trigger.click()
  await expect(menu).toBeVisible()
  await expect(menu).toHaveAttribute('role', 'menu')
  await expect(triggerWrap).toHaveAttribute('aria-expanded', 'true')
  expect(await menu.evaluate((el) => el.parentElement === document.body)).toBe(true)
  const menuId = await menu.getAttribute('id')
  expect(menuId).toBeTruthy()
  await expect(triggerWrap).toHaveAttribute('aria-controls', menuId!)
  // 点菜单项：command 事件携带 command 值，默认 hideOnClick 关闭
  await page.getByTestId('dd-basic-edit').click()
  await expect(page.getByTestId('dd-basic-result')).toHaveText('最近命令：edit')
  await expect(menu).toBeHidden()
  await expect(triggerWrap).toHaveAttribute('aria-expanded', 'false')
  // 外部点击关闭
  await trigger.click()
  await expect(menu).toBeVisible()
  await page.getByTestId('dd-basic-result').click()
  await expect(menu).toBeHidden()
  // 键盘打开聚焦首项，Enter 选中后关闭并还原焦点到触发按钮
  await trigger.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('dd-basic-edit')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('dd-basic-result')).toHaveText('最近命令：edit')
  await expect(menu).toBeHidden()
  await expect(trigger).toBeFocused()
  // ESC 关闭并还原焦点
  await trigger.focus()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Escape')
  await expect(menu).toBeHidden()
  await expect(trigger).toBeFocused()
  // disabled：不可聚焦、aria-disabled、点击不弹出
  const disabledWrap = page.locator('[data-testid="dd-disabled"] .fit-dropdown__trigger')
  await expect(disabledWrap).toHaveAttribute('tabindex', '-1')
  await expect(disabledWrap).toHaveAttribute('aria-disabled', 'true')
  // 禁用按钮 Playwright 判不可点；直接对触发器 wrapper 派发 click 验证 disabled 守卫不打开
  await disabledWrap.dispatchEvent('click')
  await expect(menu).toBeHidden()
})

test('Dropdown 键盘：Enter/方向键打开、循环导航跳过禁用、Home/End、Tab 关闭', async ({ page }) => {
  await page.goto('/demo/core/dropdown/keyboard?theme=light')
  const trigger = page.locator('[data-testid="dd-keyboard"] .fit-dropdown__trigger')
  const first = page.getByTestId('dd-keyboard-first')
  const last = page.getByTestId('dd-keyboard-last')
  const menu = page.locator('.fit-dropdown__menu:visible')
  // Enter 打开聚焦首项；ArrowDown 跳过禁用项到末项，再循环回首项
  await trigger.focus()
  await page.keyboard.press('Enter')
  await expect(first).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(last).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(first).toBeFocused()
  // ArrowUp 反向循环到末项；Home/End 直达两端
  await page.keyboard.press('ArrowUp')
  await expect(last).toBeFocused()
  await page.keyboard.press('Home')
  await expect(first).toBeFocused()
  await page.keyboard.press('End')
  await expect(last).toBeFocused()
  // Tab 关闭菜单且不抢焦点（按浏览器默认顺序走）
  await page.keyboard.press('Tab')
  await expect(menu).toBeHidden()
  // 触发器 ArrowUp 打开聚焦末项；ESC 关闭还原焦点
  await trigger.focus()
  await page.keyboard.press('ArrowUp')
  await expect(last).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(menu).toBeHidden()
  await expect(trigger).toBeFocused()
  // 触发器 ArrowDown 打开聚焦首项
  await page.keyboard.press('ArrowDown')
  await expect(first).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(menu).toBeHidden()
})

test('Dropdown：hideOnClick=false 点选不关闭', async ({ page }) => {
  await page.goto('/demo/core/dropdown/keyboard?theme=light')
  const menu = page.locator('.fit-dropdown__menu:visible')
  await page.getByTestId('dd-keep-open-trigger').click()
  await expect(menu).toBeVisible()
  await menu.getByRole('menuitem', { name: '选项 A' }).click()
  await expect(menu).toBeVisible()
  await menu.getByRole('menuitem', { name: '选项 B' }).click()
  await expect(menu).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(menu).toBeHidden()
})

test('Dropdown hover：悬停展开、移入菜单保持、移出延时关闭、ESC 关闭', async ({ page }) => {
  await page.goto('/demo/core/dropdown/hover?theme=light')
  const menu = page.locator('.fit-dropdown__menu:visible')
  await page.getByTestId('dd-hover-trigger').hover()
  await expect(menu).toBeVisible()
  // 指针移入菜单取消 200ms 关闭延时
  await menu.hover()
  await page.waitForTimeout(300)
  await expect(menu).toBeVisible()
  // 移出触发器与菜单后延时关闭
  await page.mouse.move(5, 5)
  await expect(menu).toBeHidden()
  // hover 打开后 ESC 也可关闭
  await page.getByTestId('dd-hover-trigger').hover()
  await expect(menu).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(menu).toBeHidden()
})
