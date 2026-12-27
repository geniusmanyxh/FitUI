import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { FIT_STATE_MATRIX_STATES } from '../../packages/theme/src/index'
import {
  DEFAULT_STATE,
  STATE_PREVIEW_ITEMS,
  buildStatePreviewVars,
} from '../../apps/docs/.vitepress/theme/theme-editor/theme-model'

// E05 主题编辑器状态预览：与状态矩阵共享同一份状态定义，预览变量随品牌色 / 明暗 / 圆角联动。
const here = dirname(fileURLToPath(import.meta.url))
const editorFile = resolve(here, '../../apps/docs/.vitepress/theme/theme-editor/ThemeEditor.vue')

describe('theme-editor：状态预览数据源', () => {
  it('预览状态项来自共享状态矩阵（顺序与标签一致）', () => {
    expect(STATE_PREVIEW_ITEMS.map((item) => item.state)).toEqual(
      FIT_STATE_MATRIX_STATES.map((state) => state.key),
    )
    expect(STATE_PREVIEW_ITEMS.map((item) => item.label)).toEqual(
      FIT_STATE_MATRIX_STATES.map((state) => state.label),
    )
  })

  it('预览变量：默认品牌按当前明暗取语义默认主色，并含高度 / 圆角变量', () => {
    const light = buildStatePreviewVars(DEFAULT_STATE)
    expect(light['--fit-color-primary']).toBe('#0f766e')
    expect(light['--fit-color-primary-hover']).toBe('#115e59')
    expect(light['--fit-color-primary-active']).toBe('#134e4a')
    expect(light['--fit-color-on-primary']).toBe('#ffffff')
    expect(light['--fit-control-height-md']).toBe('36px')
    expect(light['--fit-radius-md']).toBe('6px')

    const dark = buildStatePreviewVars({ ...DEFAULT_STATE, mode: 'dark' })
    expect(dark['--fit-color-primary']).toBe('#2dd4bf')
    expect(dark['--fit-color-primary-hover']).toBe('#5eead4')
    expect(dark['--fit-color-primary-active']).toBe('#14b8a6')
    expect(dark['--fit-color-on-primary']).toBe('#102421')
  })

  it('预览变量：自定义品牌色与圆角 / 尺寸联动', () => {
    const vars = buildStatePreviewVars({
      mode: 'light',
      brandColor: '#0369a1',
      size: 'lg',
      radius: 10,
    })
    expect(vars['--fit-color-primary']).toBe('#0369a1')
    expect(vars['--fit-control-height-md']).toBe('44px')
    expect(vars['--fit-radius-md']).toBe('10px')
    expect(vars['--fit-radius-card']).toBe('14px')
  })

  it('ThemeEditor 模板消费 STATE_PREVIEW_ITEMS / buildStatePreviewVars 并渲染状态预览', () => {
    const source = readFileSync(editorFile, 'utf-8')
    expect(source).toContain('STATE_PREVIEW_ITEMS')
    expect(source).toContain('buildStatePreviewVars')
    expect(source).toContain('data-testid="theme-editor-state-preview"')
    expect(source).toContain('theme-editor-state-')
  })
})
