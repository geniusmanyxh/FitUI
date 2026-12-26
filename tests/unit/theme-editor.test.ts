import { describe, expect, it } from 'vitest'
import {
  BRAND_PRESETS,
  CONTROL_HEIGHTS,
  DEFAULT_BRAND_COLOR,
  DEFAULT_STATE,
  EDITOR_DEMOS,
  buildDemoProps,
  buildThemeVariables,
  clampRadius,
  serializeThemeCss,
  themeCssFileName,
} from '../../apps/docs/.vitepress/theme/theme-editor/theme-model'

// D05 主题编辑器纯逻辑单测：CSS 变量生成 / 重置默认值 / 序列化 / 演示 props 组装。
// 品牌派生正确性由 tests/unit/theme/color.test.ts 覆盖，此处只验证接线与钳制。

describe('theme-editor：默认状态与常量', () => {
  it('默认状态：light / 默认品牌色 / md / 圆角 6', () => {
    expect(DEFAULT_STATE).toEqual({
      mode: 'light',
      brandColor: '#0f766e',
      size: 'md',
      radius: 6,
    })
    expect(DEFAULT_BRAND_COLOR).toBe('#0f766e')
  })

  it('控件高度档位与第六章主题 API 一致（28/36/44）', () => {
    expect(CONTROL_HEIGHTS).toEqual({ sm: 28, md: 36, lg: 44 })
  })

  it('预设色含默认品牌色且均为合法 6 位 hex', () => {
    expect(BRAND_PRESETS.length).toBeGreaterThanOrEqual(4)
    expect(BRAND_PRESETS.map((p) => p.value)).toContain(DEFAULT_BRAND_COLOR)
    for (const preset of BRAND_PRESETS) {
      expect(preset.value).toMatch(/^#[0-9a-f]{6}$/)
      expect(preset.label.length).toBeGreaterThan(0)
    }
  })

  it('五个预览演示 ID 为已合并的 core/<dir>/basic', () => {
    expect(EDITOR_DEMOS.map((d) => d.id)).toEqual([
      'core/button/basic',
      'core/input/basic',
      'core/card/basic',
      'core/dialog/basic',
      'core/table/basic',
    ])
    for (const demo of EDITOR_DEMOS) expect(demo.title.length).toBeGreaterThan(0)
  })
})

describe('theme-editor：buildThemeVariables', () => {
  it('默认品牌色不生成品牌变量（跟随明暗语义默认）', () => {
    for (const mode of ['light', 'dark'] as const) {
      const vars = buildThemeVariables({ ...DEFAULT_STATE, mode })
      expect(Object.keys(vars).filter((k) => k.startsWith('--fit-color-'))).toEqual([])
    }
  })

  it('默认状态生成 md 高度与默认圆角组（4/6/10/12）', () => {
    expect(buildThemeVariables(DEFAULT_STATE)).toEqual({
      '--fit-control-height-md': '36px',
      '--fit-radius-sm': '4px',
      '--fit-radius-md': '6px',
      '--fit-radius-card': '10px',
      '--fit-radius-dialog': '12px',
    })
  })

  it('自定义品牌色（命中 Teal 色板）light 派生四变量', () => {
    const vars = buildThemeVariables({ ...DEFAULT_STATE, brandColor: '#14b8a6' })
    expect(vars['--fit-color-primary']).toBe('#14b8a6')
    expect(vars['--fit-color-primary-hover']).toBe('#0d9488')
    expect(vars['--fit-color-primary-active']).toBe('#0f766e')
    expect(vars['--fit-color-on-primary']).toBe('#102421')
  })

  it('自定义品牌色 dark 派生走 dark 规则（hover 提亮 / active 压深）', () => {
    const vars = buildThemeVariables({ ...DEFAULT_STATE, mode: 'dark', brandColor: '#14b8a6' })
    expect(vars['--fit-color-primary']).toBe('#14b8a6')
    expect(vars['--fit-color-primary-hover']).toBe('#2dd4bf')
    expect(vars['--fit-color-primary-active']).toBe('#0d9488')
  })

  it('品牌色归一化：缩写 / 大小写统一为小写 6 位', () => {
    const vars = buildThemeVariables({ ...DEFAULT_STATE, brandColor: '#ABC' })
    expect(vars['--fit-color-primary']).toBe('#aabbcc')
    const upper = buildThemeVariables({ ...DEFAULT_STATE, brandColor: '#0F766E' })
    expect(Object.keys(upper).filter((k) => k.startsWith('--fit-color-'))).toEqual([])
  })

  it('尺寸档位映射到演示默认 md 档高度变量', () => {
    expect(buildThemeVariables({ ...DEFAULT_STATE, size: 'sm' })['--fit-control-height-md']).toBe(
      '28px',
    )
    expect(buildThemeVariables({ ...DEFAULT_STATE, size: 'lg' })['--fit-control-height-md']).toBe(
      '44px',
    )
  })

  it('圆角联动：sm=r-2 / md=r / card=r+4 / dialog=r+6', () => {
    const vars = buildThemeVariables({ ...DEFAULT_STATE, radius: 10 })
    expect(vars['--fit-radius-sm']).toBe('8px')
    expect(vars['--fit-radius-md']).toBe('10px')
    expect(vars['--fit-radius-card']).toBe('14px')
    expect(vars['--fit-radius-dialog']).toBe('16px')
  })

  it('圆角钳制 0..16 并取整；sm 不为负', () => {
    expect(clampRadius(-3)).toBe(0)
    expect(clampRadius(20)).toBe(16)
    expect(clampRadius(6.7)).toBe(7)
    const zero = buildThemeVariables({ ...DEFAULT_STATE, radius: 0 })
    expect(zero['--fit-radius-sm']).toBe('0px')
    expect(zero['--fit-radius-md']).toBe('0px')
    expect(zero['--fit-radius-card']).toBe('4px')
    const overflow = buildThemeVariables({ ...DEFAULT_STATE, radius: 99 })
    expect(overflow['--fit-radius-md']).toBe('16px')
    expect(overflow['--fit-radius-card']).toBe('20px')
    expect(overflow['--fit-radius-dialog']).toBe('22px')
  })
})

describe('theme-editor：buildDemoProps', () => {
  it('普通演示仅下发 style 变量集（经 attrs fallthrough 合并到演示根）', () => {
    const state = { ...DEFAULT_STATE, brandColor: '#0369a1' as string }
    expect(buildDemoProps(state, 'core/button/basic')).toEqual({
      style: buildThemeVariables(state),
    })
  })

  it('Dialog 演示自定义品牌色时追加 primaryColor prop（Teleport 浮层带品牌）', () => {
    const state = { ...DEFAULT_STATE, brandColor: '#0369A1' }
    expect(buildDemoProps(state, 'core/dialog/basic')).toEqual({
      style: buildThemeVariables(state),
      primaryColor: '#0369a1',
    })
  })

  it('Dialog 演示默认品牌色不追加 primaryColor（浮层跟随明暗语义）', () => {
    expect(buildDemoProps(DEFAULT_STATE, 'core/dialog/basic')).toEqual({
      style: buildThemeVariables(DEFAULT_STATE),
    })
  })
})

describe('theme-editor：serializeThemeCss / 文件名', () => {
  it('light 默认导出：:root 与 light 属性选择器，品牌变量取 light 语义默认', () => {
    expect(serializeThemeCss(DEFAULT_STATE)).toBe(
      [
        ':root,',
        "[data-fit-theme='light'] {",
        '  --fit-color-primary: #0f766e;',
        '  --fit-color-primary-hover: #115e59;',
        '  --fit-color-primary-active: #134e4a;',
        '  --fit-color-on-primary: #ffffff;',
        '  --fit-control-height-md: 36px;',
        '  --fit-radius-sm: 4px;',
        '  --fit-radius-md: 6px;',
        '  --fit-radius-card: 10px;',
        '  --fit-radius-dialog: 12px;',
        '}',
        '',
      ].join('\n'),
    )
  })

  it('dark 默认导出：dark 属性选择器，品牌变量取 dark 语义默认（与预览一致）', () => {
    const css = serializeThemeCss({ ...DEFAULT_STATE, mode: 'dark' })
    expect(css.startsWith("[data-fit-theme='dark'] {\n")).toBe(true)
    expect(css).toContain('  --fit-color-primary: #2dd4bf;')
    expect(css).toContain('  --fit-color-primary-hover: #5eead4;')
    expect(css).toContain('  --fit-color-primary-active: #14b8a6;')
    expect(css).toContain('  --fit-color-on-primary: #102421;')
    expect(css.endsWith('}\n')).toBe(true)
  })

  it('自定义品牌 + 尺寸 + 圆角全部进入导出', () => {
    const css = serializeThemeCss({
      mode: 'light',
      brandColor: '#14b8a6',
      size: 'lg',
      radius: 10,
    })
    expect(css).toContain('  --fit-color-primary: #14b8a6;')
    expect(css).toContain('  --fit-color-primary-hover: #0d9488;')
    expect(css).toContain('  --fit-control-height-md: 44px;')
    expect(css).toContain('  --fit-radius-card: 14px;')
  })

  it('导出文件名含主题模式', () => {
    expect(themeCssFileName('light')).toBe('fit-theme-light.css')
    expect(themeCssFileName('dark')).toBe('fit-theme-dark.css')
  })
})
