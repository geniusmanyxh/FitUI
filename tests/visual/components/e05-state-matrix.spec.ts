import {
  expect,
  stabilizeForVisual,
  test,
  VISUAL_MAX_DIFF_PIXEL_RATIO,
} from '../../../internal/testing/src/playwright/index'
import type { Locator, Page } from '@playwright/test'
import {
  FIT_STATE_MATRIX_COMPONENTS,
  getStateMatrixCellId,
  type FitStateKey,
} from '../../../packages/theme/src/state-matrix'

// E05 组件状态展示矩阵视觉基准（明 / 暗）：
// 与 docs 页面、主题编辑器预览共享 packages/theme/src/state-matrix.ts 数据源，
// 单元格 testid 由 getStateMatrixCellId 生成，避免基准与矩阵清单漂移。
// 新增基准仅覆盖矩阵示例页（core/config-provider/state-matrix 与 ai/chat/state-matrix）。

const UI_DEMO = '/demo/core/config-provider/state-matrix'
const AI_DEMO = '/demo/ai/chat/state-matrix'

const UI_SECTIONS = [
  'buttons',
  'inputs',
  'choices',
  'selection',
  'feedback',
  'overlays',
  'table-form',
] as const

const AI_SECTIONS = ['sender', 'prompts', 'bubble', 'chat'] as const

function cellOf(page: Page, componentId: string, state: FitStateKey): Locator {
  return page.getByTestId(getStateMatrixCellId(componentId, state))
}

function cellContainer(page: Page, testId: string): Locator {
  return page.locator('.state-matrix-example__cell, .ai-state-matrix__cell').filter({
    has: page.getByTestId(testId),
  })
}

for (const theme of ['light', 'dark'] as const) {
  for (const section of UI_SECTIONS) {
    test(`状态矩阵 UI ${section} ${theme} 基准`, async ({ page }) => {
      await page.goto(`${UI_DEMO}?theme=${theme}`)
      const root = page.getByTestId('state-matrix')
      await expect(root).toBeVisible()
      await stabilizeForVisual(page, theme)
      const target = page.getByTestId(`state-matrix-section-${section}`)
      await expect(target).toBeVisible()
      await expect(target).toHaveScreenshot(`e05-state-matrix-${section}-${theme}.png`, {
        threshold: 0,
        maxDiffPixelRatio: VISUAL_MAX_DIFF_PIXEL_RATIO,
      })
    })
  }

  for (const section of AI_SECTIONS) {
    test(`状态矩阵 AI ${section} ${theme} 基准`, async ({ page }) => {
      await page.goto(`${AI_DEMO}?theme=${theme}`)
      const root = page.getByTestId('ai-state-matrix')
      await expect(root).toBeVisible()
      await stabilizeForVisual(page, theme)
      const target = page.getByTestId(`ai-state-matrix-section-${section}`)
      await expect(target).toBeVisible()
      await expect(target).toHaveScreenshot(`e05-state-matrix-ai-${section}-${theme}.png`, {
        threshold: 0,
        maxDiffPixelRatio: VISUAL_MAX_DIFF_PIXEL_RATIO,
      })
    })
  }
}

// 关键交互状态（hover / focus）单元格基准：由真实指针 / 键盘驱动后截图单元格容器
// （容器 padding 容纳 2px 焦点环 + 2px 外偏移，避免 locator 裁剪焦点环）。
const interactionCases: {
  name: string
  demo: string
  componentId: string
  state: FitStateKey
  act: (page: Page, cell: Locator) => Promise<void>
}[] = [
  {
    name: 'button-hover',
    demo: UI_DEMO,
    componentId: 'button',
    state: 'hover',
    act: async (_page, cell) => {
      await cell.hover()
    },
  },
  {
    name: 'button-focus',
    demo: UI_DEMO,
    componentId: 'button',
    state: 'focus',
    act: async (_page, cell) => {
      await cell.focus()
    },
  },
  {
    name: 'input-hover',
    demo: UI_DEMO,
    componentId: 'input',
    state: 'hover',
    act: async (_page, cell) => {
      await cell.locator('input').hover()
    },
  },
  {
    name: 'input-focus',
    demo: UI_DEMO,
    componentId: 'input',
    state: 'focus',
    act: async (_page, cell) => {
      await cell.locator('input').focus()
    },
  },
  {
    name: 'select-focus',
    demo: UI_DEMO,
    componentId: 'select',
    state: 'focus',
    act: async (_page, cell) => {
      await cell.getByRole('combobox').focus()
    },
  },
  {
    name: 'ai-sender-focus',
    demo: AI_DEMO,
    componentId: 'ai-sender',
    state: 'focus',
    act: async (_page, cell) => {
      await cell.locator('textarea').focus()
    },
  },
]

for (const theme of ['light', 'dark'] as const) {
  for (const item of interactionCases) {
    test(`状态矩阵交互 ${item.name} ${theme} 基准`, async ({ page }) => {
      await page.goto(`${item.demo}?theme=${theme}`)
      await expect(
        page.getByTestId(item.demo === UI_DEMO ? 'state-matrix' : 'ai-state-matrix'),
      ).toBeVisible()
      await stabilizeForVisual(page, theme)
      const testId = getStateMatrixCellId(item.componentId, item.state)
      const cell = cellOf(page, item.componentId, item.state)
      await expect(cell).toBeVisible()
      await item.act(page, cell)
      const container = cellContainer(page, testId)
      await expect(container).toBeVisible()
      await expect(container).toHaveScreenshot(`e05-state-matrix-${item.name}-${theme}.png`, {
        threshold: 0,
        maxDiffPixelRatio: VISUAL_MAX_DIFF_PIXEL_RATIO,
      })
    })
  }
}

test('矩阵数据源覆盖的组件均在示例页有对应单元格', async ({ page }) => {
  await page.goto(`${UI_DEMO}?theme=light`)
  await expect(page.getByTestId('state-matrix')).toBeVisible()
  const uiIds = new Set(FIT_STATE_MATRIX_COMPONENTS.map((component) => component.id))
  for (const id of [
    'button',
    'input',
    'input-number',
    'textarea',
    'select',
    'checkbox',
    'radio',
    'switch',
    'form',
    'table',
    'pagination',
    'tabs',
    'menu',
    'dialog',
    'drawer',
    'tooltip',
    'popover',
    'dropdown',
    'alert',
    'message',
    'notification',
  ]) {
    expect(uiIds.has(id), `矩阵数据缺少 ${id}`).toBe(true)
  }
  for (const [componentId, state] of [
    ['button', 'default'],
    ['button', 'loading'],
    ['input', 'readonly'],
    ['select', 'error'],
    ['switch', 'loading'],
    ['table', 'loading'],
    ['form', 'error'],
    ['dialog', 'default'],
    ['drawer', 'default'],
  ] as const) {
    await expect(page.getByTestId(getStateMatrixCellId(componentId, state))).toBeVisible()
  }
})
