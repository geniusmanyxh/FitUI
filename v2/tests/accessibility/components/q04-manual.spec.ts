import { expect, expectAccessible, test } from '../../../internal/testing/src/playwright/index'
import { meetsContrast } from '../../../internal/testing/src/contrast'

// Q04 手工核查项的程序化取证（计划 13.6）：
// 对比度抽测（4.5:1 文本 / 3:1 控件边界）、可见焦点、Dialog/Drawer 暗色焦点圈闭与恢复、
// FitForm 错误 aria-describedby 关联、Message live region、可点击图标可访问名称。
// Dialog/Drawer 亮色焦点链与滚动锁已由 e2e/c06 三浏览器覆盖，此处补暗色抽样；
// BubbleList live region（role=log aria-live=polite）已由 accessibility/ai/ai.spec.ts 覆盖。

/** 读取元素前景色与其最近非透明背景色（playground.spec 先例）。 */
async function readColors(
  page: import('@playwright/test').Page,
  selector: string,
): Promise<{ fg: string; bg: string }> {
  return page.evaluate((sel) => {
    const el = document.querySelector(sel) as HTMLElement
    const fg = getComputedStyle(el).color
    let node: HTMLElement | null = el
    let bg = 'rgba(0, 0, 0, 0)'
    while (node) {
      const c = getComputedStyle(node).backgroundColor
      if (c && c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent') {
        bg = c
        break
      }
      node = node.parentElement
    }
    if (bg === 'rgba(0, 0, 0, 0)') bg = 'rgb(255, 255, 255)'
    return { fg, bg }
  }, selector)
}

for (const theme of ['light', 'dark'] as const) {
  test(`对比度抽测 ${theme}：主按钮文本 4.5:1、正文文本 4.5:1、输入框边界/底色 3:1`, async ({
    page,
  }) => {
    await page.goto(`/demo/core/button/basic?theme=${theme}`)
    await expect(page.getByRole('button', { name: '主要按钮' })).toBeVisible()
    // 主按钮（solid primary）文本 vs 按钮底色
    const btn = await page.evaluate(() => {
      const el = [...document.querySelectorAll('button')].find(
        (b) => b.textContent?.trim() === '主要按钮',
      ) as HTMLElement
      const s = getComputedStyle(el)
      return { fg: s.color, bg: s.backgroundColor }
    })
    expect(meetsContrast(btn.fg, btn.bg, 'text')).toBe(true)
    // 页面正文文本 vs 页面背景
    const body = await readColors(page, '.btn-example')
    expect(meetsContrast(body.fg, body.bg, 'text')).toBe(true)

    // 输入框：边界色 vs 页面背景，或输入框底色 vs 页面背景，任一满足 3:1 即可识别控件
    await page.goto(`/demo/core/input/features?theme=${theme}`)
    await expect(page.locator('.fit-input__wrapper').first()).toBeVisible()
    const input = await page.evaluate(() => {
      const wrapper = document.querySelector('.fit-input__wrapper') as HTMLElement
      const s = getComputedStyle(wrapper)
      let node: HTMLElement | null = wrapper.parentElement
      let pageBg = 'rgb(255, 255, 255)'
      while (node) {
        const c = getComputedStyle(node).backgroundColor
        if (c && c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent') {
          pageBg = c
          break
        }
        node = node.parentElement
      }
      return { border: s.borderTopColor, surface: s.backgroundColor, pageBg }
    })
    const borderOk = meetsContrast(input.border, input.pageBg, 'ui')
    const surfaceOk = meetsContrast(input.surface, input.pageBg, 'ui')
    expect(borderOk || surfaceOk).toBe(true)
  })

  test(`焦点可见 ${theme}：键盘 Tab 聚焦按钮/输入框呈现焦点环`, async ({ page }) => {
    await page.goto(`/demo/core/button/basic?theme=${theme}`)
    await expect(page.getByRole('button', { name: '主要按钮' })).toBeVisible()
    // 键盘 Tab 进入演示区首个按钮（:focus-visible 由键盘交互触发）
    const btn = page.getByRole('button', { name: '默认按钮' })
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab')
      if (await btn.evaluate((el) => el === document.activeElement)) break
    }
    await expect(btn).toBeFocused()
    const btnRing = await btn.evaluate((el) => {
      const s = getComputedStyle(el)
      return s.outlineStyle !== 'none' && Number.parseFloat(s.outlineWidth) > 0
    })
    expect(btnRing).toBe(true)

    await page.goto(`/demo/core/input/basic?theme=${theme}`)
    const input = page.locator('.fit-input__wrapper input').first()
    await expect(input).toBeVisible()
    await input.focus()
    const inputRing = await page
      .locator('.fit-input__wrapper')
      .first()
      .evaluate((el) => {
        const s = getComputedStyle(el)
        return (
          (s.outlineStyle !== 'none' && Number.parseFloat(s.outlineWidth) > 0) ||
          s.boxShadow !== 'none'
        )
      })
    expect(inputRing).toBe(true)
  })

  test(`Dialog ${theme} 焦点圈闭与关闭后焦点恢复`, async ({ page }) => {
    await page.goto(`/demo/core/dialog/basic?theme=${theme}`)
    const trigger = page.getByTestId('dlg-basic-open')
    const dialog = page.getByTestId('dlg-basic')
    const panel = dialog.locator('.fit-dialog__panel')
    const close = dialog.locator('.fit-dialog__close')
    const confirm = dialog.locator('.fit-dialog__confirm')
    await trigger.focus()
    await page.keyboard.press('Enter')
    await expect(panel).toBeFocused()
    await expect(panel).toHaveAttribute('aria-modal', 'true')
    // 焦点圈闭：容器 Shift+Tab 回卷末尾，末尾 Tab 回卷首个
    await page.keyboard.press('Shift+Tab')
    await expect(confirm).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(close).toBeFocused()
    await close.click()
    await expect(dialog).toBeHidden()
    await expect(trigger).toBeFocused()
    await expectAccessible(page)
  })

  test(`Drawer ${theme} 焦点圈闭与关闭后焦点恢复`, async ({ page }) => {
    await page.goto(`/demo/core/drawer/basic?theme=${theme}`)
    const trigger = page.getByTestId('drw-basic-open')
    const drawer = page.getByTestId('drw-basic')
    const panel = drawer.locator('.fit-drawer__panel')
    await trigger.focus()
    await page.keyboard.press('Enter')
    await expect(panel).toBeFocused()
    await expect(panel).toHaveAttribute('aria-modal', 'true')
    // 焦点圈闭：面板内连续 Tab 始终不逸出抽屉
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press('Tab')
      const inside = await drawer.evaluate((el) => el.contains(document.activeElement))
      expect(inside).toBe(true)
    }
    await page.keyboard.press('Escape')
    await expect(drawer).toBeHidden()
    await expect(trigger).toBeFocused()
    await expectAccessible(page)
  })
}

test('FitForm 错误关联：aria-describedby 指向 role=alert 错误文本', async ({ page }) => {
  // playground form 示例使用原生 input（不消费表单上下文，无关联可言）；
  // 错误关联由 FitUI 控件消费 FORM_ITEM_CONTEXT 实现（input.vue），
  // 故取画廊 c05「Form 错误态（挂载即校验）」分片取证（e2e/c05 先例）。
  const gallery = 'http://localhost:' + (process.env.FIT_GALLERY_TEST_PORT ?? 5310)
  await page.goto(`${gallery}/?theme=light`)
  const form = page.getByTestId('gallery-c05-form-error')
  const error = form.locator('.fit-form-item__error').first()
  await expect(error).toBeVisible()
  await expect(error).toHaveAttribute('role', 'alert')
  const errorId = await error.getAttribute('id')
  expect(errorId).toBeTruthy()
  // 首个校验失败控件（姓名输入）经 aria-describedby 关联错误文本
  const nameInput = page.locator('#gallery-c05-name')
  await expect(nameInput).toHaveAttribute('aria-describedby', errorId!)
  await expect(nameInput).toHaveAttribute('aria-invalid', 'true')
  // 修正后错误关联解除
  await nameInput.fill('张三')
  await nameInput.blur()
  await expect(nameInput).not.toHaveAttribute('aria-invalid', 'true')
  await expect(nameInput).not.toHaveAttribute('aria-describedby', errorId!)
})

test('Message live region：role=alert 且关闭按钮具可访问名称', async ({ page }) => {
  // options 示例的常驻消息 duration=0 → 队列默认 showClose=true（queue.ts），
  // basic 示例的普通消息默认无关闭按钮，故取常驻消息验证关闭图标可访问名称。
  await page.goto('/demo/core/message/options?theme=light')
  await page.getByTestId('msg-persistent').click()
  const message = page.locator('.fit-message').first()
  await expect(message).toBeVisible()
  await expect(message).toHaveAttribute('role', 'alert')
  const close = message.getByRole('button', { name: '关闭消息' })
  await expect(close).toBeVisible()
  await close.click()
  await expect(message).toBeHidden()
})

test('可点击图标可访问名称：Tag 关闭图标按钮可命名且键盘可操作', async ({ page }) => {
  await page.goto('/demo/core/tag/closable?theme=light')
  const close = page.getByRole('button', { name: '关闭标签' }).first()
  await expect(close).toBeVisible()
  const tagCount = await page.locator('.fit-tag').count()
  await close.focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('.fit-tag')).toHaveCount(tagCount - 1)
})
