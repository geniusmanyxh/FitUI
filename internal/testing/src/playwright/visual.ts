import type { Page } from '@playwright/test'
import { expect } from '@playwright/test'

/** 视觉基准允许的最大像素差异比例（任务卡约定）。 */
export const VISUAL_MAX_DIFF_PIXEL_RATIO = 0.002

export type VisualTheme = 'light' | 'dark'

/**
 * 关闭动画/过渡/光标闪烁，避免截图抖动。
 * 通过注入高优先级样式实现，跨浏览器一致。
 */
export async function disableAnimations(page: Page): Promise<void> {
  await page.addStyleTag({
    content: `
      *, *::before, *::after {
        animation: none !important;
        animation-duration: 0s !important;
        transition: none !important;
        caret-color: transparent !important;
        scroll-behavior: auto !important;
      }
    `,
  })
}

/** 等待字体加载完成，避免字体回退导致的基准漂移。 */
export async function waitForFonts(page: Page): Promise<void> {
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
}

/**
 * 依据 data-fit-theme 约定设置主题。
 * 注：暗色设计令牌由 P02 并行落地，Lead 集成后此处无需改动即可生效。
 */
export async function applyTheme(page: Page, theme: VisualTheme): Promise<void> {
  await page.evaluate((mode) => {
    document.documentElement.setAttribute('data-fit-theme', mode)
  }, theme)
}

/**
 * 视觉基准前的统一稳定化：关动画 + 等字体 + 设定主题。
 * 视口由 playwright 项目固定（visual-chromium 为 1440×900）。
 */
export async function stabilizeForVisual(page: Page, theme: VisualTheme): Promise<void> {
  await disableAnimations(page)
  await applyTheme(page, theme)
  await waitForFonts(page)
}

/**
 * 断言整页截图与基准一致（maxDiffPixelRatio=0.002）。
 * 首次运行生成基准，需随代码一并提交。
 */
export async function expectVisualBaseline(page: Page, name: string): Promise<void> {
  await expect(page).toHaveScreenshot(`${name}.png`, {
    fullPage: true,
    maxDiffPixelRatio: VISUAL_MAX_DIFF_PIXEL_RATIO,
  })
}
