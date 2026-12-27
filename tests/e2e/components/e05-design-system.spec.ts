import { fileURLToPath } from 'node:url'
import type { Locator, Page } from '@playwright/test'
import { meetsContrast } from '../../../internal/testing/src/contrast'
import { expect, test } from '../../../internal/testing/src/playwright/index'

// E05 设计系统完善 e2e：真实浏览器计算样式验证
// - 暗色/亮色语义令牌（阴影、遮罩、表面/文字/边框）与浮层继承
// - 品牌色经 ConfigProvider 传递到全部 Teleport 浮层并支持动态切换
// - prefers-reduced-motion 动效降级
// - 组件状态计算样式（hover/active/focus/disabled/readonly/error/loading）
const fixtureFile = fileURLToPath(new URL('../fixtures/integration/host.html', import.meta.url))
const hostUrl = `/@fs/${fixtureFile.replace(/\\/g, '/')}`

const MATRIX_URL = '/demo/core/config-provider/state-matrix'
const AI_MATRIX_URL = '/demo/ai/chat/state-matrix'

interface ThemeTokens {
  page: string
  surface: string
  elevated: string
  text: string
  secondary: string
  border: string
  borderControl: string
  primary: string
  onPrimary: string
  shadowLg: string
  mask: string
}

async function readTokens(page: Page): Promise<ThemeTokens> {
  return page.evaluate(() => {
    const style = getComputedStyle(document.documentElement)
    const read = (name: string) => style.getPropertyValue(name).trim()
    return {
      page: read('--fit-color-bg-page'),
      surface: read('--fit-color-bg-surface'),
      elevated: read('--fit-color-bg-elevated'),
      text: read('--fit-color-text-primary'),
      secondary: read('--fit-color-text-secondary'),
      border: read('--fit-color-border'),
      borderControl: read('--fit-color-border-control'),
      primary: read('--fit-color-primary'),
      onPrimary: read('--fit-color-on-primary'),
      shadowLg: read('--fit-shadow-lg'),
      mask: read('--fit-color-overlay-mask'),
    }
  })
}

function expectShadowAlpha(shadow: string, alpha: string): void {
  expect(shadow).not.toBe('none')
  expect(shadow).toMatch(new RegExp(`0\\.${alpha}\\)`))
}

async function css(locator: Locator, property: string): Promise<string> {
  return locator.evaluate(
    (el, prop) => getComputedStyle(el).getPropertyValue(prop).trim(),
    property,
  )
}

test.describe('E05 主题语义令牌与浮层', () => {
  test('暗色主题：表面/文字/边框令牌、暗色阴影与遮罩', async ({ page }) => {
    await page.goto(`${MATRIX_URL}?theme=dark`)
    await expect(page.getByTestId('state-matrix')).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('data-fit-theme', 'dark')

    const tokens = await readTokens(page)
    expect(tokens.page).toBe('#101416')
    expect(tokens.surface).toBe('#191e21')
    expect(tokens.elevated).toBe('#22292d')
    expect(tokens.text).toBe('#e8efee')
    expect(tokens.secondary).toBe('#a1b1af')
    expect(tokens.border).toBe('#343e40')
    expect(tokens.borderControl).toBe('#657d7b')
    expect(tokens.primary).toBe('#2dd4bf')
    expect(tokens.onPrimary).toBe('#102421')

    // Dialog：暗色表面 + 暗色阴影 + 暗色遮罩（不再使用亮色阴影）
    const dialog = page.getByTestId('state-matrix-dialog-default')
    const dialogPanel = dialog.locator('.fit-dialog__panel')
    await expect(dialogPanel).toHaveCSS('background-color', 'rgb(34, 41, 45)')
    await expect(dialogPanel).toHaveCSS('color', 'rgb(232, 239, 238)')
    expectShadowAlpha(await css(dialogPanel, 'box-shadow'), '6')
    await expect(dialog.locator('.fit-dialog__mask')).toHaveCSS('background-color', /0\.72\)/)

    // Drawer：暗色表面 + 暗色阴影
    const drawer = page.getByTestId('state-matrix-drawer-default')
    const drawerPanel = drawer.locator('.fit-drawer__panel')
    await expect(drawerPanel).toHaveCSS('background-color', 'rgb(34, 41, 45)')
    expectShadowAlpha(await css(drawerPanel, 'box-shadow'), '6')

    // Message / Notification：暗色表面 + 暗色阴影（修复暗色下亮色光晕）
    const message = page.getByTestId('state-matrix-message-default')
    await expect(message).toHaveCSS('background-color', 'rgb(34, 41, 45)')
    expectShadowAlpha(await css(message, 'box-shadow'), '6')
    const notification = page.getByTestId('state-matrix-notification-default')
    await expect(notification).toHaveCSS('background-color', 'rgb(34, 41, 45)')
    expectShadowAlpha(await css(notification, 'box-shadow'), '6')

    // Tooltip：暗色反转配色（文字主色底 + 页面色字）
    const tooltip = page.getByTestId('state-matrix-tooltip-default').locator('.fit-tooltip__popper')
    await expect(tooltip).toHaveCSS('background-color', 'rgb(232, 239, 238)')
    await expect(tooltip).toHaveCSS('color', 'rgb(16, 20, 22)')
    expectShadowAlpha(await css(tooltip, 'box-shadow'), '6')

    // Popover / Dropdown：暗色抬升表面 + 暗色阴影
    const popover = page
      .getByTestId('state-matrix-popover-default')
      .locator('.fit-popover__content')
    await expect(popover).toHaveCSS('background-color', 'rgb(34, 41, 45)')
    expectShadowAlpha(await css(popover, 'box-shadow'), '6')
    const dropdownMenu = page
      .getByTestId('state-matrix-dropdown-open')
      .locator('.fit-dropdown__menu')
    await expect(dropdownMenu).toHaveCSS('background-color', 'rgb(34, 41, 45)')
    expectShadowAlpha(await css(dropdownMenu, 'box-shadow'), '6')
  })

  test('亮色主题：阴影与遮罩使用亮色语义令牌', async ({ page }) => {
    await page.goto(`${MATRIX_URL}?theme=light`)
    await expect(page.getByTestId('state-matrix')).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('data-fit-theme', 'light')

    const tokens = await readTokens(page)
    expect(tokens.page).toBe('#f8fafa')
    expect(tokens.surface).toBe('#ffffff')
    expect(tokens.elevated).toBe('#ffffff')
    expect(tokens.text).toBe('#182322')
    expect(tokens.primary).toBe('#0f766e')

    const dialog = page.getByTestId('state-matrix-dialog-default')
    const dialogPanel = dialog.locator('.fit-dialog__panel')
    await expect(dialogPanel).toHaveCSS('background-color', 'rgb(255, 255, 255)')
    expectShadowAlpha(await css(dialogPanel, 'box-shadow'), '16')
    await expect(dialog.locator('.fit-dialog__mask')).toHaveCSS('background-color', /0\.45\)/)

    const message = page.getByTestId('state-matrix-message-default')
    expectShadowAlpha(await css(message, 'box-shadow'), '08')
    const notification = page.getByTestId('state-matrix-notification-default')
    expectShadowAlpha(await css(notification, 'box-shadow'), '14')
  })

  test('明暗主题正文、次要文字与控件边界对比度满足 WCAG AA', async ({ page }) => {
    for (const theme of ['light', 'dark'] as const) {
      await page.goto(`${MATRIX_URL}?theme=${theme}`)
      await expect(page.getByTestId('state-matrix')).toBeVisible()
      const tokens = await readTokens(page)
      expect(meetsContrast(tokens.text, tokens.page, 'text'), `${theme} 正文/页面`).toBe(true)
      expect(meetsContrast(tokens.text, tokens.surface, 'text'), `${theme} 正文/表面`).toBe(true)
      expect(meetsContrast(tokens.text, tokens.elevated, 'text'), `${theme} 正文/浮层`).toBe(true)
      expect(meetsContrast(tokens.secondary, tokens.surface, 'text'), `${theme} 次要/表面`).toBe(
        true,
      )
      expect(meetsContrast(tokens.primary, tokens.surface, 'ui'), `${theme} 主色/表面`).toBe(true)
      expect(meetsContrast(tokens.onPrimary, tokens.primary, 'text'), `${theme} 主色前景`).toBe(
        true,
      )
      expect(meetsContrast(tokens.borderControl, tokens.surface, 'ui'), `${theme} 控件边界`).toBe(
        true,
      )

      // 实际渲染元素：按钮、对话框标题、输入文本、消息文本
      const button = page.getByTestId('state-matrix-button-default')
      expect(
        meetsContrast(await css(button, 'color'), await css(button, 'background-color'), 'text'),
        `${theme} 按钮`,
      ).toBe(true)
      const dialogTitle = page
        .getByTestId('state-matrix-dialog-default')
        .locator('.fit-dialog__title')
      expect(
        meetsContrast(
          await css(dialogTitle, 'color'),
          await css(
            page.getByTestId('state-matrix-dialog-default').locator('.fit-dialog__panel'),
            'background-color',
          ),
          'text',
        ),
        `${theme} 对话框标题`,
      ).toBe(true)
      const input = page.getByTestId('state-matrix-input-default').locator('.fit-input__inner')
      expect(
        meetsContrast(
          await css(input, 'color'),
          await css(
            page.getByTestId('state-matrix-input-default').locator('.fit-input__wrapper'),
            'background-color',
          ),
          'text',
        ),
        `${theme} 输入文本`,
      ).toBe(true)
      const message = page.getByTestId('state-matrix-message-default')
      expect(
        meetsContrast(await css(message, 'color'), await css(message, 'background-color'), 'text'),
        `${theme} 消息文本`,
      ).toBe(true)
    }
  })
})

test.describe('E05 品牌色传递与动态切换', () => {
  test('Teleport 浮层继承品牌色并在切换后同步更新', async ({ page }) => {
    await page.goto(`${hostUrl}?scene=brand-teleport&theme=light`)
    const provider = page.getByTestId('brand-provider')
    const brandButton = page.getByTestId('brand-button')
    await expect(provider).toHaveAttribute('data-fit-theme', 'light')
    await expect(brandButton).toHaveCSS('background-color', 'rgb(3, 105, 161)')

    // Dialog（Teleport 到 body）继承品牌四变量
    await page.getByTestId('brand-dialog-open').click()
    const dialog = page.getByTestId('brand-dialog')
    await expect(dialog).toBeVisible()
    await expect(dialog).toHaveAttribute('data-fit-theme', 'light')
    expect(await css(dialog, '--fit-color-primary')).toContain('0369a1')
    const dialogBtn = page.getByTestId('brand-dialog-btn')
    await expect(dialogBtn).toHaveCSS('background-color', 'rgb(3, 105, 161)')
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()

    // 动态切换品牌色：Provider 内按钮立即更新
    await page.getByTestId('brand-switch').click()
    await expect(brandButton).toHaveCSS('background-color', 'rgb(185, 28, 28)')

    // Drawer 继承新品牌色
    await page.getByTestId('brand-drawer-open').click()
    const drawer = page.getByTestId('brand-drawer')
    await expect(drawer).toBeVisible()
    await expect(drawer).toHaveAttribute('data-fit-theme', 'light')
    expect(await css(drawer, '--fit-color-primary')).toContain('b91c1c')
    await expect(page.getByTestId('brand-drawer-btn')).toHaveCSS(
      'background-color',
      'rgb(185, 28, 28)',
    )
    await page.keyboard.press('Escape')
    await expect(drawer).toBeHidden()

    // Select 下拉（Teleport）继承新品牌色，选中项前景为主色
    const select = page.getByTestId('brand-select')
    await select.getByRole('combobox').click()
    const selectDropdown = page.locator('.fit-select__dropdown')
    await expect(selectDropdown).toBeVisible()
    await expect(selectDropdown).toHaveAttribute('data-fit-theme', 'light')
    expect(await css(selectDropdown, '--fit-color-primary')).toContain('b91c1c')
    await expect(selectDropdown.locator('.fit-select__option.is-selected')).toHaveCSS(
      'color',
      'rgb(185, 28, 28)',
    )
    await page.keyboard.press('Escape')
    await expect(selectDropdown).toBeHidden()

    // Tooltip（Teleport）继承新品牌色
    await page.getByTestId('brand-tooltip-trigger').hover()
    const tooltip = page.locator('.fit-tooltip__popper')
    await expect(tooltip).toBeVisible()
    await expect(tooltip).toHaveAttribute('data-fit-theme', 'light')
    expect(await css(tooltip, '--fit-color-primary')).toContain('b91c1c')
    await page.keyboard.press('Escape')
    await expect(tooltip).toBeHidden()

    // Popover（Teleport）继承新品牌色
    await page.getByTestId('brand-popover-trigger').click()
    const popover = page.locator('.fit-popover')
    await expect(popover).toBeVisible()
    await expect(popover).toHaveAttribute('data-fit-theme', 'light')
    expect(await css(popover, '--fit-color-primary')).toContain('b91c1c')
    await page.keyboard.press('Escape')
    await expect(popover).toBeHidden()

    // Dropdown 菜单（Teleport）继承新品牌色
    await page.getByTestId('brand-dropdown').locator('.fit-dropdown__trigger').click()
    const dropdownMenu = page.locator('.fit-dropdown__menu')
    await expect(dropdownMenu).toBeVisible()
    await expect(dropdownMenu).toHaveAttribute('data-fit-theme', 'light')
    expect(await css(dropdownMenu, '--fit-color-primary')).toContain('b91c1c')
    await page.keyboard.press('Escape')
    await expect(dropdownMenu).toBeHidden()

    // MessageHost / NotificationHost 继承新品牌色
    await page.getByTestId('brand-message-btn').click()
    const messageHost = page.locator('.fit-message-host')
    await expect(messageHost).toHaveAttribute('data-fit-theme', 'light')
    expect(await css(messageHost, '--fit-color-primary')).toContain('b91c1c')
    await expect(messageHost.locator('.fit-message')).toContainText('品牌消息')

    await page.getByTestId('brand-notification-btn').click()
    const notificationHost = page.locator('.fit-notification-host')
    await expect(notificationHost).toHaveAttribute('data-fit-theme', 'light')
    expect(await css(notificationHost, '--fit-color-primary')).toContain('b91c1c')
    await expect(notificationHost.locator('.fit-notification')).toContainText('品牌通知')

    // 全屏 Loading（Teleport）继承新品牌色
    await page.getByTestId('brand-loading-btn').click()
    const loading = page.locator('.fit-loading--fullscreen')
    await expect(loading).toBeVisible()
    await expect(loading).toHaveAttribute('data-fit-theme', 'light')
    expect(await css(loading, '--fit-color-primary')).toContain('b91c1c')
  })

  test('品牌色 + 暗色主题：浮层继承暗色语义令牌与品牌色', async ({ page }) => {
    await page.goto(`${hostUrl}?scene=brand-teleport&theme=light`)
    const provider = page.getByTestId('brand-provider')
    await expect(provider).toHaveAttribute('data-fit-theme', 'light')
    await page.getByTestId('brand-theme-toggle').click()
    await expect(provider).toHaveAttribute('data-fit-theme', 'dark')
    // 暗色下品牌主色保持品牌值，前景色取对比更高者（#0369a1 → 白字）
    const brandButton = page.getByTestId('brand-button')
    await expect(brandButton).toHaveCSS('background-color', 'rgb(3, 105, 161)')
    await expect(brandButton).toHaveCSS('color', 'rgb(255, 255, 255)')

    await page.getByTestId('brand-dialog-open').click()
    const dialog = page.getByTestId('brand-dialog')
    await expect(dialog).toBeVisible()
    await expect(dialog).toHaveAttribute('data-fit-theme', 'dark')
    expect(await css(dialog, '--fit-color-primary')).toContain('0369a1')
    const panel = dialog.locator('.fit-dialog__panel')
    await expect(panel).toHaveCSS('background-color', 'rgb(34, 41, 45)')
    expectShadowAlpha(await css(panel, 'box-shadow'), '6')
    await expect(page.getByTestId('brand-dialog-btn')).toHaveCSS(
      'background-color',
      'rgb(3, 105, 161)',
    )
  })
})

test.describe('E05 prefers-reduced-motion 动效降级', () => {
  test('减少动效偏好下关闭过渡与动画，默认偏好下保留', async ({ page }) => {
    await page.goto(`${MATRIX_URL}?theme=light`)
    await expect(page.getByTestId('state-matrix')).toBeVisible()
    const button = page.getByTestId('state-matrix-button-default')
    const spinner = page.getByTestId('state-matrix-button-loading').locator('.fit-button__spinner')

    // 默认偏好：按钮有过渡、spinner 有旋转动画
    expect(await css(button, 'transition-duration')).not.toBe('0s')
    expect(await css(spinner, 'animation-name')).toBe('fit-button-spin')

    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(button).toHaveCSS('transition-property', 'none')
    await expect(spinner).toHaveCSS('animation-name', 'none')

    // AI 气泡动效同样降级
    await page.goto(`${AI_MATRIX_URL}?theme=light`)
    await expect(page.getByTestId('ai-state-matrix')).toBeVisible()
    const dot = page.locator('.fit-ai-bubble__dot').first()
    const cursor = page.locator('.fit-ai-bubble__cursor').first()
    await expect(dot).toHaveCSS('animation-name', 'none')
    await expect(cursor).toHaveCSS('animation-name', 'none')

    await page.emulateMedia({ reducedMotion: 'no-preference' })
    expect(await css(dot, 'animation-name')).not.toBe('none')
    expect(await css(cursor, 'animation-name')).not.toBe('none')
  })
})

test.describe('E05 组件状态计算样式', () => {
  test('Button / Input / Select / Dropdown / Form 状态', async ({ page }) => {
    await page.goto(`${MATRIX_URL}?theme=light`)
    await expect(page.getByTestId('state-matrix')).toBeVisible()

    // Dropdown：菜单项 hover 状态层、禁用项透明度（先于其他点击，避免外部点击关闭内联菜单）
    const dropdownOpen = page.getByTestId('state-matrix-dropdown-open')
    const dropdownItem = dropdownOpen.locator('.fit-dropdown__item').first()
    await dropdownItem.hover()
    await expect(dropdownItem).toHaveCSS('background-color', /0\.06\)/)
    await expect(dropdownOpen.locator('.fit-dropdown__item:disabled')).toHaveCSS('opacity', '0.5')

    // Button：default / hover / active / focus / disabled / loading
    const buttonDefault = page.getByTestId('state-matrix-button-default')
    await expect(buttonDefault).toHaveCSS('background-color', 'rgb(15, 118, 110)')
    const buttonHover = page.getByTestId('state-matrix-button-hover')
    await buttonHover.hover()
    await expect(buttonHover).toHaveCSS('background-color', 'rgb(17, 94, 89)')
    const buttonActive = page.getByTestId('state-matrix-button-active')
    await buttonActive.hover()
    await page.mouse.down()
    await expect(buttonActive).toHaveCSS('background-color', 'rgb(19, 78, 74)')
    await page.mouse.up()
    const buttonFocus = page.getByTestId('state-matrix-button-focus')
    await buttonActive.focus()
    await page.keyboard.press('Tab')
    await expect(buttonFocus).toBeFocused()
    await expect(buttonFocus).toHaveCSS('outline-style', 'solid')
    await expect(buttonFocus).toHaveCSS('outline-color', 'rgb(15, 118, 110)')
    await expect(page.getByTestId('state-matrix-button-disabled')).toHaveCSS('opacity', '0.5')
    await expect(page.getByTestId('state-matrix-button-loading')).toHaveCSS('opacity', '0.7')

    // Input：default / hover / focus / readonly / error / disabled
    const inputDefault = page.getByTestId('state-matrix-input-default')
    const inputWrapper = inputDefault.locator('.fit-input__wrapper')
    await expect(inputWrapper).toHaveCSS('border-color', 'rgb(100, 123, 121)')
    await inputDefault.hover()
    await expect(inputWrapper).toHaveCSS('border-color', 'rgb(17, 94, 89)')
    const inputFocus = page.getByTestId('state-matrix-input-focus')
    await inputFocus.locator('input').click()
    await expect(inputFocus.locator('.fit-input__wrapper')).toHaveCSS(
      'border-color',
      'rgb(15, 118, 110)',
    )
    await expect(inputFocus.locator('.fit-input__wrapper')).toHaveCSS('outline-style', 'solid')
    const inputReadonly = page.getByTestId('state-matrix-input-readonly')
    await expect(inputReadonly.locator('.fit-input__wrapper')).toHaveCSS(
      'background-color',
      'rgb(248, 250, 250)',
    )
    await expect(inputReadonly.locator('.fit-input__wrapper')).toHaveCSS(
      'border-color',
      'rgb(223, 231, 230)',
    )
    const inputError = page.getByTestId('state-matrix-input-error')
    await expect(inputError.locator('.fit-input__wrapper')).toHaveCSS(
      'border-color',
      'rgb(185, 28, 28)',
    )
    await expect(page.getByTestId('state-matrix-input-disabled')).toHaveCSS('opacity', '0.5')

    // Select：展开下拉，选中项主色前景，悬停项使用可见状态层（浅色下不再白底）
    const selectDefault = page.getByTestId('state-matrix-select-default')
    await selectDefault.getByRole('combobox').click()
    const selectDropdown = page.locator('.fit-select__dropdown:visible')
    await expect(selectDropdown).toBeVisible()
    await expect(selectDropdown.locator('.fit-select__option.is-selected')).toHaveCSS(
      'color',
      'rgb(15, 118, 110)',
    )
    const firstOption = selectDropdown.locator('.fit-select__option').first()
    await firstOption.hover()
    await expect(firstOption).toHaveCSS('background-color', /0\.06\)/)
    await page.keyboard.press('Escape')
    await expect(selectDropdown).toBeHidden()

    // Form：禁用标签透明度、错误标签 danger 色
    const formDisabled = page.getByTestId('state-matrix-form-disabled')
    await expect(formDisabled.locator('.fit-input')).toHaveCSS('opacity', '0.5')
    const formError = page.getByTestId('state-matrix-form-error')
    await expect(formError.locator('.fit-form-item__label')).toHaveCSS('color', 'rgb(185, 28, 28)')
  })

  test('暗色主题状态层与 AI 组件状态', async ({ page }) => {
    await page.goto(`${MATRIX_URL}?theme=dark`)
    await expect(page.getByTestId('state-matrix')).toBeVisible()
    const selectDefault = page.getByTestId('state-matrix-select-default')
    await selectDefault.getByRole('combobox').click()
    const selectDropdown = page.locator('.fit-select__dropdown:visible')
    await expect(selectDropdown).toBeVisible()
    const firstOption = selectDropdown.locator('.fit-select__option').first()
    await firstOption.hover()
    await expect(firstOption).toHaveCSS('background-color', /0\.06\)/)
    await page.keyboard.press('Escape')

    await page.goto(`${AI_MATRIX_URL}?theme=light`)
    await expect(page.getByTestId('ai-state-matrix')).toBeVisible()

    // AI Sender：default / hover / focus / disabled / loading / error
    const senderDefault = page.getByTestId('state-matrix-ai-sender-default')
    const senderBody = senderDefault.locator('.fit-ai-sender__body')
    await expect(senderBody).toHaveCSS('border-color', 'rgb(100, 123, 121)')
    const senderHover = page.getByTestId('state-matrix-ai-sender-hover')
    await senderHover.hover()
    await expect(senderHover.locator('.fit-ai-sender__body')).toHaveCSS(
      'border-color',
      'rgb(17, 94, 89)',
    )
    const senderFocus = page.getByTestId('state-matrix-ai-sender-focus')
    await senderFocus.locator('textarea').click()
    await expect(senderFocus.locator('.fit-ai-sender__body')).toHaveCSS(
      'border-color',
      'rgb(15, 118, 110)',
    )
    const senderDisabled = page.getByTestId('state-matrix-ai-sender-disabled')
    await expect(senderDisabled.locator('.fit-ai-sender__body')).toHaveCSS(
      'border-color',
      'rgb(223, 231, 230)',
    )
    await expect(senderDisabled.locator('.fit-ai-sender__body')).toHaveCSS(
      'background-color',
      'rgb(248, 250, 250)',
    )
    await expect(
      page.getByTestId('state-matrix-ai-sender-loading').locator('.fit-ai-sender__body'),
    ).toHaveCSS('border-color', 'rgb(15, 118, 110)')
    const senderError = page.getByTestId('state-matrix-ai-sender-error')
    await expect(senderError.locator('.fit-ai-sender__body')).toHaveCSS(
      'border-color',
      'rgb(185, 28, 28)',
    )
    await senderError.locator('textarea').click()
    await expect(senderError.locator('.fit-ai-sender__body')).toHaveCSS(
      'outline-color',
      'rgb(185, 28, 28)',
    )

    // AI Prompts：hover 主色边界、禁用透明度
    const promptsHover = page.getByTestId('state-matrix-ai-prompts-hover')
    const promptItem = promptsHover.locator('.fit-ai-prompts__item').first()
    await promptItem.hover()
    await expect(promptItem).toHaveCSS('border-color', 'rgb(17, 94, 89)')
    const promptsDisabled = page.getByTestId('state-matrix-ai-prompts-disabled')
    await expect(promptsDisabled.locator('.fit-ai-prompts__item').first()).toHaveCSS(
      'opacity',
      '0.5',
    )

    // AI Bubble：错误态边界 danger
    const bubbleError = page.getByTestId('state-matrix-ai-bubble-error')
    await expect(bubbleError.locator('.fit-ai-bubble__content')).toHaveCSS(
      'border-color',
      'rgb(185, 28, 28)',
    )
  })
})
