import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import {
  FIT_STATE_MATRIX_COMPONENTS,
  FIT_STATE_MATRIX_STATES,
  getStateMatrixCellId,
  getStateMatrixComponent,
  getStateMatrixStatesFor,
  type FitStateKey,
} from '../../../packages/theme/src/index'

// E05 组件状态展示矩阵：共享数据源（docs 页面 / 视觉回归 / 主题编辑器共同消费）。
const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')

function readRepo(rel: string): string {
  return readFileSync(resolve(repoRoot, rel), 'utf-8')
}

const REQUIRED_STATES: FitStateKey[] = [
  'default',
  'hover',
  'active',
  'focus',
  'disabled',
  'loading',
  'readonly',
  'error',
]

const REQUIRED_COMPONENTS = [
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
  'ai-sender',
  'ai-prompts',
  'ai-bubble',
  'ai-chat',
] as const

describe('E05 状态矩阵数据源', () => {
  it('八种状态按固定顺序定义且含中文标签与说明', () => {
    expect(FIT_STATE_MATRIX_STATES.map((state) => state.key)).toEqual(REQUIRED_STATES)
    for (const state of FIT_STATE_MATRIX_STATES) {
      expect(state.label.length, state.key).toBeGreaterThan(0)
      expect(state.description.length, state.key).toBeGreaterThan(0)
    }
  })

  it('覆盖全部主要交互组件（含 AI 组件）', () => {
    const ids = FIT_STATE_MATRIX_COMPONENTS.map((component) => component.id)
    for (const id of REQUIRED_COMPONENTS) {
      expect(ids, `缺少组件 ${id}`).toContain(id)
    }
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('每个组件状态集合非空、含 default 且均为合法状态键', () => {
    for (const component of FIT_STATE_MATRIX_COMPONENTS) {
      expect(component.name.length, component.id).toBeGreaterThan(0)
      expect(component.title.length, component.id).toBeGreaterThan(0)
      expect(component.states.length, component.id).toBeGreaterThan(0)
      expect(component.states, component.id).toContain('default')
      for (const state of component.states) {
        expect(REQUIRED_STATES, `${component.id} 非法状态 ${state}`).toContain(state)
      }
    }
  })

  it('关键组件状态覆盖符合任务卡要求', () => {
    const expectations: Record<string, FitStateKey[]> = {
      button: ['hover', 'active', 'focus', 'disabled', 'loading'],
      input: ['hover', 'focus', 'disabled', 'readonly', 'error'],
      'input-number': ['hover', 'focus', 'disabled', 'readonly', 'error'],
      textarea: ['hover', 'focus', 'disabled', 'readonly', 'error'],
      select: ['hover', 'focus', 'disabled', 'error'],
      checkbox: ['hover', 'active', 'focus', 'disabled', 'readonly', 'error'],
      radio: ['hover', 'active', 'focus', 'disabled', 'readonly', 'error'],
      switch: ['hover', 'active', 'focus', 'disabled', 'loading', 'readonly', 'error'],
      form: ['disabled', 'error'],
      table: ['hover', 'focus', 'loading'],
      pagination: ['hover', 'active', 'focus', 'disabled'],
      tabs: ['hover', 'active', 'focus', 'disabled'],
      menu: ['hover', 'active', 'focus', 'disabled'],
      dialog: ['focus'],
      drawer: ['focus'],
      dropdown: ['hover', 'active', 'focus', 'disabled'],
      'ai-sender': ['hover', 'focus', 'disabled', 'loading', 'error'],
      'ai-prompts': ['hover', 'active', 'focus', 'disabled'],
      'ai-bubble': ['loading', 'error'],
    }
    for (const [id, states] of Object.entries(expectations)) {
      const component = getStateMatrixComponent(id)
      expect(component, `缺少组件 ${id}`).toBeDefined()
      for (const state of states) {
        expect(component!.states, `${id} 缺少状态 ${state}`).toContain(state)
      }
    }
  })

  it('每种状态至少被一个组件使用（无死状态）', () => {
    for (const state of REQUIRED_STATES) {
      const used = FIT_STATE_MATRIX_COMPONENTS.filter((component) =>
        component.states.includes(state),
      )
      expect(used.length, `状态 ${state} 未被任何组件使用`).toBeGreaterThan(0)
    }
  })

  it('辅助函数：单元格 id / 组件查询 / 状态列表', () => {
    expect(getStateMatrixCellId('button', 'hover')).toBe('state-matrix-button-hover')
    expect(getStateMatrixCellId('ai-sender', 'loading')).toBe('state-matrix-ai-sender-loading')
    expect(getStateMatrixComponent('input')?.title).toBe('Input 输入框')
    expect(getStateMatrixComponent('not-exist')).toBeUndefined()
    expect(getStateMatrixStatesFor('button')).toEqual(getStateMatrixComponent('button')!.states)
    expect(getStateMatrixStatesFor('not-exist')).toEqual([])
  })
})

describe('E05 状态矩阵共享消费（docs 页面 / 主题编辑器 / 视觉回归）', () => {
  it('docs 状态矩阵组件与页面消费共享数据源', () => {
    const component = readRepo('apps/docs/.vitepress/theme/StateMatrix.vue')
    expect(component).toContain('FIT_STATE_MATRIX_COMPONENTS')
    expect(component).toContain('FIT_STATE_MATRIX_STATES')
    expect(component).toContain('getStateMatrixCellId')
    const page = readRepo('apps/docs/theme/states.md')
    expect(page).toContain('<StateMatrix')
    expect(page).toContain('core/config-provider/state-matrix')
  })

  it('主题编辑器预览消费共享状态数据源', () => {
    const editor = readRepo('apps/docs/.vitepress/theme/theme-editor/ThemeEditor.vue')
    expect(editor).toContain('STATE_PREVIEW_ITEMS')
    expect(editor).toContain('buildStatePreviewVars')
    const model = readRepo('apps/docs/.vitepress/theme/theme-editor/theme-model.ts')
    expect(model).toContain('FIT_STATE_MATRIX_STATES')
  })

  it('视觉回归 spec 消费共享数据源并覆盖明暗两套矩阵基准', () => {
    const spec = readRepo('tests/visual/components/e05-state-matrix.spec.ts')
    expect(spec).toContain('FIT_STATE_MATRIX_COMPONENTS')
    expect(spec).toContain('getStateMatrixCellId')
    expect(spec).toContain('core/config-provider/state-matrix')
    expect(spec).toContain('ai/chat/state-matrix')
    expect(spec).toContain("'light'")
    expect(spec).toContain("'dark'")
  })
})
