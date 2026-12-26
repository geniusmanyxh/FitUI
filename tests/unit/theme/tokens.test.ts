import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

// 注意：不能用 new URL(相对路径, import.meta.url)，Vite 会将其改写为 http 资源地址。
const here = dirname(fileURLToPath(import.meta.url))

function readCss(name: string): string {
  return readFileSync(resolve(here, '../../../packages/theme/src/styles', name), 'utf-8')
}

/** 提取指定选择器块的声明内容（选择器需独占一行开头） */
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

const TEAL: Record<string, string> = {
  '50': '#f0fdfa',
  '100': '#ccfbf1',
  '200': '#99f6e4',
  '300': '#5eead4',
  '400': '#2dd4bf',
  '500': '#14b8a6',
  '600': '#0d9488',
  '700': '#0f766e',
  '800': '#115e59',
  '900': '#134e4a',
  '950': '#042f2e',
}

const SEMANTIC_LIGHT: Record<string, string> = {
  '--fit-color-primary': '#0f766e',
  '--fit-color-primary-hover': '#115e59',
  '--fit-color-primary-active': '#134e4a',
  '--fit-color-on-primary': '#ffffff',
  '--fit-color-bg-page': '#f8fafa',
  '--fit-color-bg-surface': '#ffffff',
  '--fit-color-bg-elevated': '#ffffff',
  '--fit-color-text-primary': '#182322',
  '--fit-color-text-secondary': '#526563',
  '--fit-color-border': '#dfe7e6',
  '--fit-color-border-control': '#647b79',
  '--fit-color-success': '#15803d',
  '--fit-color-warning': '#b45309',
  '--fit-color-danger': '#b91c1c',
  '--fit-color-info': '#0369a1',
}

const SEMANTIC_DARK: Record<string, string> = {
  '--fit-color-primary': '#2dd4bf',
  '--fit-color-primary-hover': '#5eead4',
  '--fit-color-primary-active': '#14b8a6',
  '--fit-color-on-primary': '#102421',
  '--fit-color-bg-page': '#101416',
  '--fit-color-bg-surface': '#191e21',
  '--fit-color-bg-elevated': '#22292d',
  '--fit-color-text-primary': '#e8efee',
  '--fit-color-text-secondary': '#a1b1af',
  '--fit-color-border': '#343e40',
  '--fit-color-border-control': '#657d7b',
  '--fit-color-success': '#4ade80',
  '--fit-color-warning': '#fbbf24',
  '--fit-color-danger': '#f87171',
  '--fit-color-info': '#7dd3fc',
}

describe('theme：三级 Design Tokens CSS 与 spec 完全一致', () => {
  it('primitive：Teal 色板全 11 阶', () => {
    const block = blockOf(readCss('primitive.css'), ':root')
    for (const [step, value] of Object.entries(TEAL)) {
      expect(declOf(block, `--fit-teal-${step}`)).toBe(value)
    }
  })

  it('primitive：字体栈覆盖 Windows/macOS/中文，代码用系统等宽', () => {
    const block = blockOf(readCss('primitive.css'), ':root')
    const font = declOf(block, '--fit-font-family')
    expect(font).toContain('system-ui')
    expect(font).toContain('segoe ui')
    expect(font).toContain('pingfang sc')
    expect(font).toContain('microsoft yahei')
    const code = declOf(block, '--fit-font-family-code')
    expect(code).toContain('ui-monospace')
    expect(code).toContain('consolas')
  })

  it('primitive：间距序列 4/8/12/16/20/24/32/40/48', () => {
    const block = blockOf(readCss('primitive.css'), ':root')
    for (const n of [4, 8, 12, 16, 20, 24, 32, 40, 48]) {
      expect(declOf(block, `--fit-space-${n}`)).toBe(`${n}px`)
    }
  })

  it('primitive：控件 28/36/44、圆角 4/6/10/12、边框 1px、焦点 2px 偏移 2px', () => {
    const block = blockOf(readCss('primitive.css'), ':root')
    expect(declOf(block, '--fit-control-height-sm')).toBe('28px')
    expect(declOf(block, '--fit-control-height-md')).toBe('36px')
    expect(declOf(block, '--fit-control-height-lg')).toBe('44px')
    expect(declOf(block, '--fit-radius-sm')).toBe('4px')
    expect(declOf(block, '--fit-radius-md')).toBe('6px')
    expect(declOf(block, '--fit-radius-card')).toBe('10px')
    expect(declOf(block, '--fit-radius-dialog')).toBe('12px')
    expect(declOf(block, '--fit-border-width')).toBe('1px')
    expect(declOf(block, '--fit-focus-ring-width')).toBe('2px')
    expect(declOf(block, '--fit-focus-ring-offset')).toBe('2px')
  })

  it('primitive：动效 120/180/240ms、图标 14/16/20/24、排版 14/22 12/18 16/24 28/36', () => {
    const block = blockOf(readCss('primitive.css'), ':root')
    expect(declOf(block, '--fit-duration-fast')).toBe('120ms')
    expect(declOf(block, '--fit-duration-base')).toBe('180ms')
    expect(declOf(block, '--fit-duration-overlay')).toBe('240ms')
    for (const n of [14, 16, 20, 24]) {
      expect(declOf(block, `--fit-icon-size-${n}`)).toBe(`${n}px`)
    }
    expect(declOf(block, '--fit-font-size-body')).toBe('14px')
    expect(declOf(block, '--fit-line-height-body')).toBe('22px')
    expect(declOf(block, '--fit-font-size-aux')).toBe('12px')
    expect(declOf(block, '--fit-line-height-aux')).toBe('18px')
    expect(declOf(block, '--fit-font-size-title')).toBe('16px')
    expect(declOf(block, '--fit-line-height-title')).toBe('24px')
    expect(declOf(block, '--fit-font-size-page-title')).toBe('28px')
    expect(declOf(block, '--fit-line-height-page-title')).toBe('36px')
  })

  it('semantic：light 15 组语义色（:root 与 [data-fit-theme=light]）', () => {
    const css = readCss('semantic.css')
    const rootBlock = blockOf(css, ':root')
    for (const [name, value] of Object.entries(SEMANTIC_LIGHT)) {
      expect(declOf(rootBlock, name)).toBe(value)
    }
    expect(css).toContain("[data-fit-theme='light']")
  })

  it('semantic：dark 15 组语义色由 data-fit-theme 属性驱动', () => {
    const css = readCss('semantic.css')
    const darkBlock = blockOf(css, "[data-fit-theme='dark']")
    for (const [name, value] of Object.entries(SEMANTIC_DARK)) {
      expect(declOf(darkBlock, name)).toBe(value)
    }
  })

  it('semantic：无 JS 时 prefers-color-scheme 兜底跟随 OS 暗色', () => {
    const css = readCss('semantic.css')
    expect(css).toContain('@media (prefers-color-scheme: dark)')
    const fallback = blockOf(css, ':root:not([data-fit-theme])')
    expect(declOf(fallback, '--fit-color-primary')).toBe('#2dd4bf')
    expect(declOf(fallback, '--fit-color-bg-page')).toBe('#101416')
  })

  it('base：焦点轮廓 2px 偏移 2px 且引用语义主色', () => {
    const css = readCss('base.css')
    const block = blockOf(css, ':where(:focus-visible)')
    expect(block).toContain('var(--fit-focus-ring-width)')
    expect(block).toContain('var(--fit-color-primary)')
    expect(block).toContain('outline-offset: var(--fit-focus-ring-offset)')
  })

  it('base：prefers-reduced-motion 全局降级', () => {
    const css = readCss('base.css')
    expect(css).toContain('@media (prefers-reduced-motion: reduce)')
    expect(css).toContain('animation-duration: 0.01ms !important')
    expect(css).toContain('transition-duration: 0.01ms !important')
  })

  it('component 层：示例变量在组件选择器内解析（局部主题覆盖可传递）', () => {
    const css = readCss('base.css')
    const block = blockOf(css, '.fit-surface')
    expect(declOf(block, '--fit-surface-bg')).toBe('var(--fit-color-bg-surface)')
    expect(block).toContain('background: var(--fit-surface-bg)')
  })

  it('index.css 聚合三级样式', () => {
    const css = readCss('index.css')
    expect(css).toContain("@import './primitive.css'")
    expect(css).toContain("@import './semantic.css'")
    expect(css).toContain("@import './base.css'")
  })
})
