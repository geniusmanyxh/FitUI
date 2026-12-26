import { expect, test } from '../../../internal/testing/src/playwright/index'

// C06 浮层组件 e2e：打 playground 独立演示页（/demo/core/<组件>/<示例>）。
// 覆盖开关/ESC/遮罩关闭、焦点圈定（Tab 循环）与关闭后焦点还原、滚动锁计数恢复、
// 嵌套浮层 z-index 递增与 ESC 顶层栈、嵌套 Provider 暗色浮层、v-loading 指令响应式切换。
// 跨浏览器注意：WebKit 鼠标点击按钮会使按钮失焦（focus→body），焦点还原链断言
// 统一用 focus() + Enter 键盘激活触发按钮，保证打开前 activeElement 恒为触发元素。

test('Dialog：打开/关闭按钮/确定/取消与焦点还原', async ({ page }) => {
  await page.goto('/demo/core/dialog/basic?theme=light')
  const trigger = page.getByTestId('dlg-basic-open')
  const dialog = page.getByTestId('dlg-basic')
  const panel = dialog.locator('.fit-dialog__panel')
  await expect(dialog).toBeHidden()
  await trigger.focus()
  await page.keyboard.press('Enter')
  await expect(dialog).toBeVisible()
  await expect(page.getByTestId('dlg-basic-state')).toHaveText('开')
  await expect(panel).toHaveAttribute('role', 'dialog')
  await expect(panel).toHaveAttribute('aria-modal', 'true')
  // aria-labelledby 关联标题文本
  const labelledBy = await panel.getAttribute('aria-labelledby')
  expect(labelledBy).toBeTruthy()
  await expect(dialog.locator(`#${labelledBy}`)).toHaveText('基础对话框')
  // Teleport 到 body；打开时聚焦面板容器
  expect(await dialog.evaluate((el) => el.parentElement === document.body)).toBe(true)
  await expect(panel).toBeFocused()
  // 关闭按钮关闭后焦点还原触发按钮
  await dialog.locator('.fit-dialog__close').click()
  await expect(dialog).toBeHidden()
  await expect(page.getByTestId('dlg-basic-state')).toHaveText('关')
  await expect(trigger).toBeFocused()
  // 确定关闭
  await trigger.focus()
  await page.keyboard.press('Enter')
  await dialog.locator('.fit-dialog__confirm').click()
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()
  // 取消关闭
  await trigger.focus()
  await page.keyboard.press('Enter')
  await dialog.locator('.fit-dialog__cancel').click()
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()
})

test('Dialog：ESC 与遮罩点击关闭、滚动锁加解', async ({ page }) => {
  await page.goto('/demo/core/dialog/basic?theme=light')
  const trigger = page.getByTestId('dlg-basic-open')
  const dialog = page.getByTestId('dlg-basic')
  await trigger.focus()
  await page.keyboard.press('Enter')
  await expect(dialog).toBeVisible()
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden')
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('')
  // 遮罩点击：面板居中且 marginTop 15vh，左上角 (5,5) 恒为裸露遮罩
  await trigger.focus()
  await page.keyboard.press('Enter')
  await expect(dialog).toBeVisible()
  await dialog.locator('.fit-dialog__mask').click({ position: { x: 5, y: 5 } })
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('')
})

test('Dialog：焦点圈定 Tab 循环', async ({ page }) => {
  await page.goto('/demo/core/dialog/basic?theme=light')
  const trigger = page.getByTestId('dlg-basic-open')
  const dialog = page.getByTestId('dlg-basic')
  const panel = dialog.locator('.fit-dialog__panel')
  const close = dialog.locator('.fit-dialog__close')
  const cancel = dialog.locator('.fit-dialog__cancel')
  const confirm = dialog.locator('.fit-dialog__confirm')
  await trigger.focus()
  await page.keyboard.press('Enter')
  await expect(panel).toBeFocused()
  // 容器上 Shift+Tab 回卷到最后一个可聚焦元素（确定）
  await page.keyboard.press('Shift+Tab')
  await expect(confirm).toBeFocused()
  // 末尾 Tab 循环回首个（关闭按钮）
  await page.keyboard.press('Tab')
  await expect(close).toBeFocused()
  // 中间顺序走原生 Tab：关闭 → 取消 → 确定
  await page.keyboard.press('Tab')
  await expect(cancel).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(confirm).toBeFocused()
  // 首个 Shift+Tab 回卷到末尾
  await page.keyboard.press('Shift+Tab')
  await expect(cancel).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(close).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(confirm).toBeFocused()
})

test('Dialog：beforeClose 拦截与自定义标题/底部插槽', async ({ page }) => {
  await page.goto('/demo/core/dialog/custom?theme=light')
  const trigger = page.getByTestId('dlg-custom-open')
  const dialog = page.getByTestId('dlg-custom')
  await trigger.focus()
  await page.keyboard.press('Enter')
  await expect(dialog).toBeVisible()
  await expect(dialog).toHaveClass(/is-center/)
  await expect(dialog.locator('.fit-dialog__panel')).toHaveAttribute('style', /width: 420px/)
  await expect(dialog.locator('.fit-dialog__title')).toHaveText('自定义标题插槽')
  // 未勾选“允许关闭”：ESC / 遮罩 / 关闭按钮均被 beforeClose 拦截
  await page.keyboard.press('Escape')
  await expect(dialog).toBeVisible()
  await dialog.locator('.fit-dialog__mask').click({ position: { x: 5, y: 5 } })
  await expect(dialog).toBeVisible()
  await dialog.locator('.fit-dialog__close').click()
  await expect(dialog).toBeVisible()
  await expect(page.getByTestId('dlg-custom-state')).toHaveText('开')
  // 勾选放行后关闭按钮生效
  await page.getByTestId('dlg-custom-allow').click()
  await dialog.locator('.fit-dialog__close').click()
  await expect(dialog).toBeHidden()
  await expect(page.getByTestId('dlg-custom-state')).toHaveText('关')
  // 自定义 footer 插槽：完成并关闭
  await trigger.focus()
  await page.keyboard.press('Enter')
  await expect(dialog).toBeVisible()
  await page.getByTestId('dlg-custom-done').click()
  await expect(dialog).toBeHidden()
})

test('Dialog 嵌套：z-index 递增/ESC 顶层/滚动锁计数/焦点还原链/暗色浮层', async ({ page }) => {
  await page.goto('/demo/core/dialog/nested?theme=light')
  const outer = page.getByTestId('dlg-nested-outer')
  const drawer = page.getByTestId('dlg-nested-drawer')
  const inner = page.getByTestId('dlg-nested-inner')
  const outerTrigger = page.getByTestId('dlg-nested-open')
  const drawerTrigger = page.getByTestId('dlg-nested-drawer-open')
  const innerTrigger = page.getByTestId('dlg-nested-inner-open')
  await outerTrigger.focus()
  await page.keyboard.press('Enter')
  await expect(outer).toBeVisible()
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden')
  await drawerTrigger.focus()
  await page.keyboard.press('Enter')
  await expect(drawer).toBeVisible()
  await innerTrigger.focus()
  await page.keyboard.press('Enter')
  await expect(inner).toBeVisible()
  // 三层 z-index 经 nextZIndex 单调递增（基数 2000）
  const zOuter = Number(await outer.evaluate((el) => (el as HTMLElement).style.zIndex))
  const zDrawer = Number(await drawer.evaluate((el) => (el as HTMLElement).style.zIndex))
  const zInner = Number(await inner.evaluate((el) => (el as HTMLElement).style.zIndex))
  expect(zOuter).toBeGreaterThan(2000)
  expect(zDrawer).toBeGreaterThan(zOuter)
  expect(zInner).toBeGreaterThan(zDrawer)
  // 嵌套 Provider 暗色主题经 teleportProps 绑到 body 下的浮层根节点
  await expect(inner).toHaveAttribute('data-fit-theme', 'dark')
  await expect(outer).not.toHaveAttribute('data-fit-theme', 'dark')
  // ESC 只关最顶层；焦点逐层还原触发按钮；滚动锁计数未归零不恢复
  await page.keyboard.press('Escape')
  await expect(inner).toBeHidden()
  await expect(drawer).toBeVisible()
  await expect(innerTrigger).toBeFocused()
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden')
  await page.keyboard.press('Escape')
  await expect(drawer).toBeHidden()
  await expect(outer).toBeVisible()
  await expect(drawerTrigger).toBeFocused()
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden')
  await page.keyboard.press('Escape')
  await expect(outer).toBeHidden()
  await expect(outerTrigger).toBeFocused()
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('')
  await expect(page.getByTestId('dlg-nested-state')).toHaveText('外关/抽屉关/内关')
})

test('Drawer：打开/底部关闭/关闭按钮/ESC/遮罩与焦点还原', async ({ page }) => {
  await page.goto('/demo/core/drawer/basic?theme=light')
  const trigger = page.getByTestId('drw-basic-open')
  const drawer = page.getByTestId('drw-basic')
  const panel = drawer.locator('.fit-drawer__panel')
  await trigger.focus()
  await page.keyboard.press('Enter')
  await expect(drawer).toBeVisible()
  await expect(page.getByTestId('drw-basic-state')).toHaveText('开')
  await expect(drawer).toHaveClass(/is-right/)
  await expect(panel).toHaveAttribute('role', 'dialog')
  await expect(panel).toHaveAttribute('aria-modal', 'true')
  // 默认 md 档 500px 宽（内联样式，不受窄视口 CSS 截断影响）
  await expect(panel).toHaveAttribute('style', /width: 500px/)
  await expect(panel).toBeFocused()
  // show-footer 底部关闭按钮
  await drawer.locator('.fit-drawer__footer-close').click()
  await expect(drawer).toBeHidden()
  await expect(page.getByTestId('drw-basic-state')).toHaveText('关')
  await expect(trigger).toBeFocused()
  // 关闭按钮
  await trigger.focus()
  await page.keyboard.press('Enter')
  await drawer.locator('.fit-drawer__close').click()
  await expect(drawer).toBeHidden()
  await expect(trigger).toBeFocused()
  // ESC
  await trigger.focus()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Escape')
  await expect(drawer).toBeHidden()
  await expect(trigger).toBeFocused()
  // 遮罩点击：右贴边 md(500px) 面板在窄视口铺满全宽，遮罩无裸露区域时派发点击保留事件语义
  await trigger.focus()
  await page.keyboard.press('Enter')
  await expect(drawer).toBeVisible()
  const mask = drawer.locator('.fit-drawer__mask')
  if ((page.viewportSize()?.width ?? 0) > 560) {
    await mask.click({ position: { x: 5, y: 5 } })
  } else {
    await mask.dispatchEvent('click')
  }
  await expect(drawer).toBeHidden()
  await expect(trigger).toBeFocused()
})

test('Drawer：四方向贴边与 sm/lg 尺寸档位', async ({ page }) => {
  await page.goto('/demo/core/drawer/directions?theme=light')
  const drawer = page.getByTestId('drw-dir')
  const panel = drawer.locator('.fit-drawer__panel')
  // md → sm（300px）
  await page.getByTestId('drw-dir-size').click()
  await expect(page.getByTestId('drw-dir-state')).toHaveText('right/sm/关')
  for (const pos of ['left', 'right', 'top', 'bottom'] as const) {
    await page.getByTestId(`drw-dir-open-${pos}`).click()
    await expect(drawer).toBeVisible()
    await expect(drawer).toHaveClass(new RegExp(`is-${pos}`))
    const prop = pos === 'left' || pos === 'right' ? 'width' : 'height'
    await expect(panel).toHaveAttribute('style', new RegExp(`${prop}: 300px`))
    await page.keyboard.press('Escape')
    await expect(drawer).toBeHidden()
  }
  // sm → lg（700px）
  await page.getByTestId('drw-dir-size').click()
  await page.getByTestId('drw-dir-open-right').click()
  await expect(panel).toHaveAttribute('style', /width: 700px/)
  await page.keyboard.press('Escape')
  await expect(drawer).toBeHidden()
  await expect(page.getByTestId('drw-dir-state')).toHaveText('right/lg/关')
})

test('Loading：spin/pulse/dots 指示器与覆盖容器切换', async ({ page }) => {
  await page.goto('/demo/core/loading/basic?theme=light')
  for (const type of ['spin', 'pulse', 'dots'] as const) {
    const item = page.getByTestId(`ld-basic-${type}`)
    await expect(item.locator(`.fit-loading__indicator--${type}`)).toBeVisible()
    await expect(item.locator('.fit-loading__text')).toHaveText(type)
    await expect(item.locator('.fit-loading__spinner')).toHaveAttribute('role', 'status')
  }
  await expect(page.getByTestId('ld-basic-sm').locator('.fit-loading__indicator--sm')).toBeVisible()
  await expect(page.getByTestId('ld-basic-lg').locator('.fit-loading__indicator--lg')).toBeVisible()
  // 覆盖容器形态：loading 切换挂/卸覆盖层，业务内容保留
  const cover = page.getByTestId('ld-cover')
  await expect(cover).toHaveClass(/fit-loading-container/)
  await expect(cover.locator('.fit-loading--cover')).toBeVisible()
  await expect(cover.locator('.fit-loading__text')).toHaveText('加载中…')
  await page.getByTestId('ld-cover-toggle').click()
  await expect(page.getByTestId('ld-cover-state')).toHaveText('空闲')
  await expect(cover.locator('.fit-loading--cover')).toHaveCount(0)
  await expect(cover).toContainText('覆盖容器业务内容')
  await page.getByTestId('ld-cover-toggle').click()
  await expect(cover.locator('.fit-loading--cover')).toBeVisible()
})

test('Loading：fullscreen 组件自动关闭与滚动锁', async ({ page }) => {
  await page.goto('/demo/core/loading/basic?theme=light')
  await page.getByTestId('ld-fullscreen-open').click()
  const fullscreen = page.locator('body > .fit-loading--fullscreen')
  await expect(fullscreen).toBeVisible()
  await expect(page.getByTestId('ld-fullscreen-state')).toHaveText('加载中')
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden')
  // 示例 1.5s 后自动关闭：遮罩卸载、滚动锁恢复
  await expect(fullscreen).toHaveCount(0, { timeout: 4000 })
  await expect(page.getByTestId('ld-fullscreen-state')).toHaveText('空闲')
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('')
})

test('vLoading：容器遮罩响应式切换与 aria-busy/定位还原', async ({ page }) => {
  await page.goto('/demo/core/loading/directive?theme=light')
  const box = page.getByTestId('ld-dir-box')
  await expect(box.locator('.fit-loading-mask')).toBeVisible()
  await expect(box).toHaveAttribute('aria-busy', 'true')
  // static 宿主补 relative 锚定遮罩
  expect(await box.evaluate((el) => (el as HTMLElement).style.position)).toBe('relative')
  await page.getByTestId('ld-dir-toggle').click()
  await expect(page.getByTestId('ld-dir-state')).toHaveText('空闲')
  await expect(box.locator('.fit-loading-mask')).toHaveCount(0)
  await expect(box).not.toHaveAttribute('aria-busy', 'true')
  expect(await box.evaluate((el) => (el as HTMLElement).style.position)).toBe('')
  // 响应式再激活
  await page.getByTestId('ld-dir-toggle').click()
  await expect(page.getByTestId('ld-dir-state')).toHaveText('加载中')
  await expect(box.locator('.fit-loading-mask')).toBeVisible()
  await expect(box).toHaveAttribute('aria-busy', 'true')
  // 无 value 静态宿主恒激活
  await expect(page.getByTestId('ld-dir-static').locator('.fit-loading-mask')).toBeVisible()
})

test('vLoading：fullscreen 修饰符挂 body/层级/滚动锁与自动关闭', async ({ page }) => {
  await page.goto('/demo/core/loading/directive?theme=light')
  await page.getByTestId('ld-dir-fullscreen').click()
  const mask = page.locator('body > .fit-loading-mask--fullscreen')
  await expect(mask).toBeVisible()
  const zIndex = Number(await mask.evaluate((el) => (el as HTMLElement).style.zIndex))
  expect(zIndex).toBeGreaterThan(2000)
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden')
  // 示例 1.5s 后自动关闭：附加 DOM 移除、滚动锁恢复
  await expect(mask).toHaveCount(0, { timeout: 4000 })
  await expect(page.getByTestId('ld-dir-fullscreen-state')).toHaveText('空闲')
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('')
})
