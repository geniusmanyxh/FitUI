import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { contrastRatio } from '../../../packages/theme/src/index'

// E05 语义令牌层：补齐阴影 / 动效 / 状态层 / 排版别名与明暗对比度基线。
// 读取真实 CSS 文件断言取值，防止组件样式绕过语义层硬编码。

const here = dirname(fileURLToPath(import.meta.url))
const stylesDir = resolve(here, '../../../packages/theme/src/styles')

function readCss(name: string): string {
  return readFileSync(resolve(stylesDir, name), 'utf-8')
}

/** 提取指定选择器块的声明内容（选择器需独占一行开头）。 */
function blockOf(css: string, selector: string): string {
  const start = css.indexOf(selector)
  expect(start, `缺少选择器 ${selector}`).toBeGreaterThanOrEqual(0)
  const open = css.indexOf('{', start)
  const close = css.indexOf('}', open)
  return css.slice(open + 1, close)
}

function declOf(block: string, name: string): string {
  const re = new RegExp(`${name}\\s*:\\s*([^;]+);`)
  const m = re.exec(block)
  expect(m, `缺少变量 ${name}`).not.toBeNull()
  return m![1]!.trim().toLowerCase()
}

function hasDecl(block: string, name: string): boolean {
  return new RegExp(`${name}\\s*:`).test(block)
}

describe('E05 primitive：补齐动效缓动 / 专用时长 / 字重 / 胶囊圆角', () => {
  it('缓动与专用时长令牌', () => {
    const block = blockOf(readCss('primitive.css'), ':root')
    expect(declOf(block, '--fit-ease-standard')).toBe('ease')
    expect(declOf(block, '--fit-ease-linear')).toBe('linear')
    expect(declOf(block, '--fit-ease-in-out')).toBe('ease-in-out')
    expect(declOf(block, '--fit-duration-spin')).toBe('800ms')
    expect(declOf(block, '--fit-duration-pulse')).toBe('1200ms')
    expect(declOf(block, '--fit-duration-bounce')).toBe('1000ms')
    expect(declOf(block, '--fit-duration-indeterminate')).toBe('1500ms')
    expect(declOf(block, '--fit-duration-progress')).toBe('300ms')
  })

  it('字重与胶囊 / 圆形圆角令牌', () => {
    const block = blockOf(readCss('primitive.css'), ':root')
    expect(declOf(block, '--fit-font-weight-regular')).toBe('400')
    expect(declOf(block, '--fit-font-weight-medium')).toBe('500')
    expect(declOf(block, '--fit-font-weight-semibold')).toBe('600')
    expect(declOf(block, '--fit-radius-pill')).toBe('999px')
    expect(declOf(block, '--fit-radius-circle')).toBe('50%')
  })
})

describe('E05 semantic-tokens：排版 / 动效 / 状态层 / 阴影语义层', () => {
  it('index.css 在 semantic 与 base 之间聚合 semantic-tokens.css', () => {
    const css = readCss('index.css')
    const semantic = css.indexOf("@import './semantic.css'")
    const tokens = css.indexOf("@import './semantic-tokens.css'")
    const base = css.indexOf("@import './base.css'")
    expect(tokens).toBeGreaterThan(semantic)
    expect(base).toBeGreaterThan(tokens)
  })

  it('排版语义别名映射 primitive 字号 / 行高', () => {
    const block = blockOf(readCss('semantic-tokens.css'), ':root')
    expect(declOf(block, '--fit-text-aux-size')).toBe('var(--fit-font-size-aux)')
    expect(declOf(block, '--fit-text-aux-line-height')).toBe('var(--fit-line-height-aux)')
    expect(declOf(block, '--fit-text-body-size')).toBe('var(--fit-font-size-body)')
    expect(declOf(block, '--fit-text-body-line-height')).toBe('var(--fit-line-height-body)')
    expect(declOf(block, '--fit-text-title-size')).toBe('var(--fit-font-size-title)')
    expect(declOf(block, '--fit-text-title-line-height')).toBe('var(--fit-line-height-title)')
    expect(declOf(block, '--fit-text-page-title-size')).toBe('var(--fit-font-size-page-title)')
    expect(declOf(block, '--fit-text-page-title-line-height')).toBe(
      'var(--fit-line-height-page-title)',
    )
  })

  it('动效语义别名映射时长与缓动', () => {
    const block = blockOf(readCss('semantic-tokens.css'), ':root')
    expect(declOf(block, '--fit-motion-duration-fast')).toBe('var(--fit-duration-fast)')
    expect(declOf(block, '--fit-motion-duration-base')).toBe('var(--fit-duration-base)')
    expect(declOf(block, '--fit-motion-duration-overlay')).toBe('var(--fit-duration-overlay)')
    expect(declOf(block, '--fit-motion-duration-spin')).toBe('var(--fit-duration-spin)')
    expect(declOf(block, '--fit-motion-duration-pulse')).toBe('var(--fit-duration-pulse)')
    expect(declOf(block, '--fit-motion-duration-bounce')).toBe('var(--fit-duration-bounce)')
    expect(declOf(block, '--fit-motion-duration-indeterminate')).toBe(
      'var(--fit-duration-indeterminate)',
    )
    expect(declOf(block, '--fit-motion-duration-progress')).toBe('var(--fit-duration-progress)')
    expect(declOf(block, '--fit-motion-duration-shimmer')).toBe(
      'calc(var(--fit-duration-base) * 8)',
    )
    expect(declOf(block, '--fit-motion-ease-standard')).toBe('var(--fit-ease-standard)')
    expect(declOf(block, '--fit-motion-ease-linear')).toBe('var(--fit-ease-linear)')
    expect(declOf(block, '--fit-motion-ease-in-out')).toBe('var(--fit-ease-in-out)')
  })

  it('状态层：禁用 / 加载透明度', () => {
    const block = blockOf(readCss('semantic-tokens.css'), ':root')
    expect(declOf(block, '--fit-opacity-disabled')).toBe('0.5')
    expect(declOf(block, '--fit-opacity-loading')).toBe('0.7')
  })

  it('阴影与遮罩：light 语义阴影 / 遮罩与 dark 独立定义', () => {
    const css = readCss('semantic-tokens.css')
    const light = blockOf(css, ":root,\n[data-fit-theme='light']")
    expect(declOf(light, '--fit-shadow-xs')).toContain('0 2px 8px')
    expect(declOf(light, '--fit-shadow-xs')).toContain('var(--fit-color-text-primary) 8%')
    expect(declOf(light, '--fit-shadow-sm')).toContain('0 4px 12px')
    expect(declOf(light, '--fit-shadow-sm')).toContain('var(--fit-color-text-primary) 12%')
    expect(declOf(light, '--fit-shadow-md')).toContain('0 4px 16px')
    expect(declOf(light, '--fit-shadow-md')).toContain('var(--fit-color-text-primary) 14%')
    expect(declOf(light, '--fit-shadow-lg')).toContain('0 12px 32px')
    expect(declOf(light, '--fit-shadow-lg')).toContain('var(--fit-color-text-primary) 16%')
    expect(declOf(light, '--fit-color-overlay-mask')).toContain('var(--fit-color-text-primary) 45%')
    expect(declOf(light, '--fit-state-hover-bg')).toContain('var(--fit-color-text-primary) 6%')
    expect(declOf(light, '--fit-state-active-bg')).toContain('var(--fit-color-text-primary) 10%')

    const dark = blockOf(css, "[data-fit-theme='dark']")
    for (const name of [
      '--fit-shadow-xs',
      '--fit-shadow-sm',
      '--fit-shadow-md',
      '--fit-shadow-lg',
    ]) {
      expect(declOf(dark, name), name).toContain('var(--fit-color-bg-page) 60%')
    }
    expect(declOf(dark, '--fit-color-overlay-mask')).toContain('var(--fit-color-bg-page) 72%')
    expect(declOf(dark, '--fit-state-hover-bg')).toContain('var(--fit-color-text-primary) 6%')
    expect(declOf(dark, '--fit-state-active-bg')).toContain('var(--fit-color-text-primary) 10%')
  })

  it('无 JS 暗色兜底同步阴影 / 遮罩 / 状态层', () => {
    const css = readCss('semantic-tokens.css')
    expect(css).toContain('@media (prefers-color-scheme: dark)')
    const fallback = blockOf(css, ':root:not([data-fit-theme])')
    expect(declOf(fallback, '--fit-shadow-sm')).toContain('var(--fit-color-bg-page) 60%')
    expect(declOf(fallback, '--fit-color-overlay-mask')).toContain('var(--fit-color-bg-page) 72%')
    expect(hasDecl(fallback, '--fit-state-hover-bg')).toBe(true)
  })
})

describe('E05 明暗语义色对比度基线（WCAG AA）', () => {
  const css = readCss('semantic.css')
  const light = blockOf(css, ':root')
  const dark = blockOf(css, "[data-fit-theme='dark']")

  const pairs = [
    ['--fit-color-text-primary', '--fit-color-bg-surface', 4.5],
    ['--fit-color-text-primary', '--fit-color-bg-elevated', 4.5],
    ['--fit-color-text-primary', '--fit-color-bg-page', 4.5],
    ['--fit-color-text-secondary', '--fit-color-bg-surface', 4.5],
    ['--fit-color-text-secondary', '--fit-color-bg-elevated', 4.5],
    ['--fit-color-text-secondary', '--fit-color-bg-page', 4.5],
    ['--fit-color-border-control', '--fit-color-bg-surface', 3],
    ['--fit-color-border-control', '--fit-color-bg-page', 3],
    ['--fit-color-border-control', '--fit-color-bg-elevated', 3],
    ['--fit-color-on-primary', '--fit-color-primary', 4.5],
    ['--fit-color-on-primary', '--fit-color-primary-hover', 4.5],
    ['--fit-color-on-primary', '--fit-color-primary-active', 4.5],
    ['--fit-color-primary', '--fit-color-bg-surface', 4.5],
    ['--fit-color-primary', '--fit-color-bg-page', 4.5],
    ['--fit-color-primary', '--fit-color-bg-elevated', 4.5],
    ['--fit-color-success', '--fit-color-bg-surface', 4.5],
    ['--fit-color-warning', '--fit-color-bg-surface', 4.5],
    ['--fit-color-danger', '--fit-color-bg-surface', 4.5],
    ['--fit-color-info', '--fit-color-bg-surface', 4.5],
    ['--fit-color-success', '--fit-color-bg-page', 4.5],
    ['--fit-color-warning', '--fit-color-bg-page', 4.5],
    ['--fit-color-danger', '--fit-color-bg-page', 4.5],
    ['--fit-color-info', '--fit-color-bg-page', 4.5],
    ['--fit-color-success', '--fit-color-bg-elevated', 4.5],
    ['--fit-color-warning', '--fit-color-bg-elevated', 4.5],
    ['--fit-color-danger', '--fit-color-bg-elevated', 4.5],
    ['--fit-color-info', '--fit-color-bg-elevated', 4.5],
  ] as const

  for (const [theme, block] of [
    ['light', light],
    ['dark', dark],
  ] as const) {
    it(`${theme}：文本 / 控件边框 / 主色 / 状态色对比度达标`, () => {
      for (const [fgName, bgName, min] of pairs) {
        const fg = declOf(block, fgName)
        const bg = declOf(block, bgName)
        const ratio = contrastRatio(fg, bg)
        expect(
          ratio,
          `${theme} ${fgName}(${fg}) on ${bgName}(${bg}) = ${ratio.toFixed(2)} < ${min}`,
        ).toBeGreaterThanOrEqual(min)
      }
    })
  }
})
