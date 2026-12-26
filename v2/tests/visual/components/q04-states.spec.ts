import {
  expect,
  stabilizeForVisual,
  test,
  VISUAL_MAX_DIFF_PIXEL_RATIO,
} from '../../../internal/testing/src/playwright/index'
import type { Locator, Page } from '@playwright/test'

// Q04 交互控件关键状态视觉基准（计划 13.5：Hover/Focus/Disabled）。
// 复用既有画廊分片（c01/c04/c05/c11）驱动状态，不新增分片、不改 app.vue：
// 新增基准即可在本 worktree 落盘并全绿，无需等待 Lead 接线。
// 截图取控件所在 section（padding 20px 容纳焦点环），避免 locator 裁剪焦点环。
// threshold: 0（逐像素颜色零容忍，a01 先例），比例阈值沿用全局常量。
test.use({ baseURL: 'http://localhost:' + (process.env.FIT_GALLERY_TEST_PORT ?? 5310) })

function sectionWith(page: Page, inner: Locator): Locator {
  return page.locator('section.fit-gallery__section').filter({ has: inner })
}

interface StateCase {
  name: string
  section: (page: Page) => Locator
  act?: (page: Page) => Promise<void>
}

const cases: StateCase[] = [
  {
    name: 'button-hover',
    section: (page) => sectionWith(page, page.getByTestId('gallery-counter')),
    act: async (page) => {
      await page.getByTestId('gallery-counter').hover()
    },
  },
  {
    name: 'button-focus',
    section: (page) => sectionWith(page, page.getByTestId('gallery-counter')),
    act: async (page) => {
      await page.getByTestId('gallery-counter').focus()
    },
  },
  {
    name: 'button-disabled',
    section: (page) => sectionWith(page, page.getByTestId('gallery-disabled')),
  },
  {
    name: 'input-hover',
    section: (page) => sectionWith(page, page.getByTestId('gallery-in-basic')),
    act: async (page) => {
      await page.getByTestId('gallery-in-basic').locator('input').hover()
    },
  },
  {
    name: 'input-focus',
    section: (page) => sectionWith(page, page.getByTestId('gallery-in-basic')),
    act: async (page) => {
      await page.getByTestId('gallery-in-basic').locator('input').focus()
    },
  },
  {
    name: 'input-disabled',
    section: (page) =>
      page
        .getByTestId('gallery-c05')
        .locator('section.fit-gallery__section')
        .filter({ has: page.getByRole('heading', { name: 'Input 状态 × 尺寸', exact: true }) }),
  },
  {
    name: 'checkbox-disabled',
    section: (page) =>
      sectionWith(page, page.getByRole('heading', { name: 'Checkbox 状态 × 尺寸', exact: true })),
  },
  {
    name: 'switch-disabled',
    section: (page) =>
      sectionWith(page, page.getByRole('heading', { name: 'Switch 状态 × 尺寸', exact: true })),
  },
  {
    name: 'select-focus',
    section: (page) => sectionWith(page, page.getByTestId('gallery-select-md')),
    act: async (page) => {
      await page.getByTestId('gallery-select-md').getByRole('combobox').focus()
    },
  },
  {
    name: 'select-disabled',
    section: (page) => sectionWith(page, page.getByTestId('gallery-select-disabled')),
  },
  {
    name: 'textarea-focus',
    section: (page) => sectionWith(page, page.getByTestId('gallery-ta-autosize')),
    act: async (page) => {
      await page.getByTestId('gallery-ta-autosize').locator('textarea').focus()
    },
  },
]

for (const theme of ['light', 'dark'] as const) {
  for (const state of cases) {
    test(`交互状态 ${state.name} ${theme} 基准`, async ({ page }) => {
      await page.goto(`/?theme=${theme}`)
      const section = state.section(page)
      await expect(section).toBeVisible()
      await stabilizeForVisual(page, theme)
      await state.act?.(page)
      await expect(section).toHaveScreenshot(`q04-state-${state.name}-${theme}.png`, {
        threshold: 0,
        maxDiffPixelRatio: VISUAL_MAX_DIFF_PIXEL_RATIO,
      })
    })
  }
}
