import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

// E05 组件样式纪律与状态覆盖：只引用 Design Tokens、无硬编码色值/魔法数字、
// 动效组件全部具备 prefers-reduced-motion 降级、关键交互状态规则存在。

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')

interface CssFile {
  id: string
  path: string
  css: string
}

function collectComponentCss(): CssFile[] {
  const files: CssFile[] = []
  for (const kind of ['ui', 'ai'] as const) {
    const srcDir = resolve(repoRoot, 'packages', kind, 'src')
    for (const entry of readdirSync(srcDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue
      const file = join(srcDir, entry.name, 'style', 'index.css')
      try {
        files.push({
          id: `${kind}/${entry.name}`,
          path: file,
          css: readFileSync(file, 'utf-8'),
        })
      } catch {
        // 无样式目录的组件跳过
      }
    }
  }
  return files
}

const componentCss = collectComponentCss()

function cssOf(id: string): string {
  const file = componentCss.find((item) => item.id === id)
  expect(file, `缺少组件样式 ${id}`).toBeDefined()
  return file!.css
}

/** 去掉注释与 @keyframes 块，避免关键帧内的中间透明度误判为状态硬编码。 */
function stripCommentsAndKeyframes(css: string): string {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/@keyframes\s+[^{]+\{(?:[^{}]*\{[^}]*\})*[^}]*\}/g, '')
}

describe('E05 组件样式：只引用 Design Tokens（无硬编码色值 / 魔法数字）', () => {
  it('组件 CSS 无硬编码十六进制色值与 rgb/rgba 字面量', () => {
    for (const file of componentCss) {
      const css = stripCommentsAndKeyframes(file.css)
      expect(css, `${file.id} 含硬编码 hex`).not.toMatch(/#[0-9a-fA-F]{3,8}\b/)
      expect(css, `${file.id} 含硬编码 rgb`).not.toMatch(/\brgba?\(/)
    }
  })

  it('阴影一律引用 --fit-shadow-* 语义令牌', () => {
    for (const file of componentCss) {
      const css = stripCommentsAndKeyframes(file.css)
      const shadows = [...css.matchAll(/box-shadow\s*:\s*([^;]+);/g)].map((m) => m[1]!.trim())
      for (const value of shadows) {
        if (value === 'none') continue
        expect(value, `${file.id} 阴影未使用语义令牌：${value}`).toMatch(
          /^var\(--(?:fit-shadow-(?:xs|sm|md|lg)|_fit-[a-z0-9-]+)\)$/,
        )
      }
      if (shadows.some((value) => value !== 'none')) {
        expect(css, `${file.id} 未引用 --fit-shadow-* 语义令牌`).toContain('var(--fit-shadow-')
      }
    }
  })

  it('动效时长与缓动一律引用 --fit-motion-* 语义令牌', () => {
    for (const file of componentCss) {
      const css = stripCommentsAndKeyframes(file.css)
      expect(css, `${file.id} 直接引用 primitive 时长`).not.toMatch(/var\(--fit-duration-/)
      const lines = css.split('\n').filter((line) => /(?:animation|transition)\s*:/.test(line))
      for (const line of lines) {
        const literal = line.replace(/var\([^)]*\)/g, '')
        expect(literal, `${file.id} 硬编码缓动：${line.trim()}`).not.toMatch(
          /\b(?:ease|ease-in|ease-out|ease-in-out|linear)\b/,
        )
        expect(literal, `${file.id} 硬编码时长：${line.trim()}`).not.toMatch(/\b\d*\.?\d+m?s\b/)
      }
    }
  })

  it('禁用 / 加载透明度引用 --fit-opacity-* 状态令牌', () => {
    for (const file of componentCss) {
      const css = stripCommentsAndKeyframes(file.css)
      expect(css, `${file.id} 硬编码禁用透明度`).not.toMatch(/opacity\s*:\s*0\.5\s*;/)
      expect(css, `${file.id} 硬编码加载透明度`).not.toMatch(/opacity\s*:\s*0\.7\s*;/)
    }
  })

  it('字重引用 --fit-font-weight-* 令牌', () => {
    for (const file of componentCss) {
      const css = stripCommentsAndKeyframes(file.css)
      expect(css, `${file.id} 硬编码字重`).not.toMatch(/font-weight\s*:\s*(?:500|600)\s*;/)
    }
  })

  it('胶囊 / 圆形圆角引用 --fit-radius-pill / --fit-radius-circle', () => {
    for (const file of componentCss) {
      const css = stripCommentsAndKeyframes(file.css)
      expect(css, `${file.id} 硬编码胶囊圆角`).not.toMatch(/border-radius\s*:\s*999px\s*;/)
      expect(css, `${file.id} 硬编码圆形圆角`).not.toMatch(/border-radius\s*:\s*50%\s*;/)
    }
  })

  it('排版引用 --fit-text-* 语义令牌（不直接引用 primitive 字号 / 行高）', () => {
    for (const file of componentCss) {
      const css = stripCommentsAndKeyframes(file.css)
      expect(css, `${file.id} 直接引用 primitive 字号`).not.toMatch(/var\(--fit-font-size-/)
      expect(css, `${file.id} 直接引用 primitive 行高`).not.toMatch(/var\(--fit-line-height-/)
    }
  })

  it('组件样式不再包含暗色专属覆盖（主题切换统一经语义令牌）', () => {
    for (const file of componentCss) {
      const css = stripCommentsAndKeyframes(file.css)
      expect(css, `${file.id} 含 data-fit-theme 覆盖`).not.toContain('data-fit-theme')
    }
  })
})

describe('E05 减少动态效果：含动效的组件全部具备组件级降级', () => {
  it('每个含 animation / transition 的组件 CSS 均声明 prefers-reduced-motion: reduce', () => {
    const missing: string[] = []
    for (const file of componentCss) {
      const css = stripCommentsAndKeyframes(file.css)
      if (/(?:animation|transition)\s*:/.test(css) && !css.includes('prefers-reduced-motion')) {
        missing.push(file.id)
      }
    }
    expect(missing, `缺少组件级 reduced-motion 降级：${missing.join(', ')}`).toEqual([])
  })

  it('降级块内显式关闭 animation / transition', () => {
    for (const file of componentCss) {
      const css = stripCommentsAndKeyframes(file.css)
      if (!css.includes('prefers-reduced-motion')) continue
      const media = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'))
      expect(media, `${file.id} 降级块未关闭 animation/transition`).toMatch(
        /(?:animation|transition)\s*:\s*none/,
      )
    }
  })
})

describe('E05 交互状态补齐（Focus / Hover / Active / Disabled / Loading / Readonly / Error）', () => {
  it('Input / InputNumber / Textarea：只读视觉、错误焦点环、悬停与激活态', () => {
    const input = cssOf('ui/input')
    expect(input).toMatch(
      /\.fit-input\.is-readonly\s+\.fit-input__wrapper\s*\{[^}]*background:\s*var\(--fit-color-bg-page\)/,
    )
    expect(input).toMatch(
      /\.fit-input\.is-error\s+\.fit-input__wrapper:focus-within\s*\{[^}]*outline-color:\s*var\(--fit-color-danger\)/,
    )

    const number = cssOf('ui/input-number')
    expect(number.replace(/\s+/g, '')).toMatch(
      /\.fit-input-number:where\(.*?:not\(:focus-within\)\):hover\.fit-input-number__inner/,
    )
    expect(number).toMatch(/\.fit-input-number__decrease:active:not\(:disabled\)/)
    expect(number).toMatch(
      /\.fit-input-number\.is-readonly\s+\.fit-input-number__inner\s*\{[^}]*background:\s*var\(--fit-color-bg-page\)/,
    )
    expect(number).toMatch(
      /\.fit-input-number\.is-error:focus-within\s*\{[^}]*outline-color:\s*var\(--fit-color-danger\)/,
    )

    const textarea = cssOf('ui/textarea')
    expect(textarea).toMatch(
      /\.fit-textarea\.is-readonly\s+\.fit-textarea__inner\s*\{[^}]*background:\s*var\(--fit-color-bg-page\)/,
    )
    expect(textarea).toMatch(
      /\.fit-textarea\.is-error\s+\.fit-textarea__inner:focus\s*\{[^}]*outline-color:\s*var\(--fit-color-danger\)/,
    )
  })

  it('Select / Dropdown：选项悬停与选中态在明暗两套均可见（状态层令牌）', () => {
    const select = cssOf('ui/select')
    expect(select).toMatch(
      /\.fit-select__option\.is-active\s*\{[^}]*background:\s*var\(--fit-state-hover-bg\)/,
    )
    expect(select).toMatch(
      /\.fit-select__option\.is-selected\s*\{[^}]*background:\s*color-mix\(in srgb,\s*var\(--fit-color-primary\)/,
    )
    expect(select.replace(/\s+/g, '')).toMatch(
      /\.fit-select:where\(.*?\)\.fit-select__wrapper:active\{[^}]*border-color:var\(--fit-color-primary-active\)/,
    )
    expect(select).toMatch(
      /\.fit-select\.is-error\s+\.fit-select__wrapper:focus-within\s*\{[^}]*outline-color:\s*var\(--fit-color-danger\)/,
    )

    const dropdown = cssOf('ui/dropdown')
    expect(dropdown).toMatch(
      /\.fit-dropdown__item:hover:not\(:disabled\),\s*\.fit-dropdown__item:focus-visible\s*\{[^}]*background:\s*var\(--fit-state-hover-bg\)/,
    )
    expect(dropdown).toMatch(
      /\.fit-dropdown__item:active:not\(:disabled\)\s*\{[^}]*background:\s*var\(--fit-state-active-bg\)/,
    )
  })

  it('Switch / Pagination / Tabs / Menu：激活态与焦点态补齐', () => {
    const sw = cssOf('ui/switch')
    expect(sw).toMatch(
      /\.fit-switch:not\(\.is-checked\):not\(\.is-disabled\):not\(\.is-readonly\):not\(\.is-loading\):active\s*\{[^}]*background:/,
    )

    const pg = cssOf('ui/pagination')
    expect(pg).toMatch(/\.fit-pagination__prev:active:not\(:disabled\)/)
    expect(pg).toMatch(/\.fit-pagination__item\.is-active:hover:not\(:disabled\)/)
    expect(pg).toMatch(/\.fit-pagination\.is-disabled\s+\.fit-pagination__total/)

    const tabs = cssOf('ui/tabs')
    expect(tabs).toMatch(/\.fit-tabs__tab:active:not\(:disabled\)/)
    expect(tabs).toMatch(/\.fit-tabs__close:focus-visible\s*\{[^}]*outline:/)
    expect(tabs).toMatch(/\.fit-tabs__add:active(?::not\(:disabled\))?\s*\{/)

    const menu = cssOf('ui/menu')
    expect(menu).toMatch(
      /\.fit-menu__item:active:not\(:disabled\)\s*\{[^}]*background:\s*var\(--fit-state-active-bg\)/,
    )
  })

  it('Dialog / Drawer / Alert / Message / Notification：关闭按钮激活态与遮罩 / 阴影令牌', () => {
    for (const id of ['ui/dialog', 'ui/drawer'] as const) {
      const css = cssOf(id)
      expect(css).toMatch(/background:\s*var\(--fit-color-overlay-mask\)/)
      expect(css).toMatch(/box-shadow:\s*var\(--fit-shadow-lg\)/)
      expect(css).toMatch(/__close:active\s*\{[^}]*background:\s*var\(--fit-state-active-bg\)/)
    }
    for (const id of ['ui/alert', 'ui/message', 'ui/notification'] as const) {
      const css = cssOf(id)
      expect(css, id).toMatch(/__close:active\s*\{[^}]*background:/)
    }
  })

  it('Form / Table / CodeBlock / Breadcrumb：错误标签、排序与复制焦点态', () => {
    const form = cssOf('ui/form')
    expect(form).toMatch(
      /\.fit-form-item\.is-error\s+\.fit-form-item__label\s*\{[^}]*color:\s*var\(--fit-color-danger\)/,
    )

    const table = cssOf('ui/table')
    expect(table).toMatch(
      /\.fit-table__sort-trigger:hover\s*\{[^}]*color:\s*var\(--fit-color-primary\)/,
    )
    expect(table).toMatch(
      /\.fit-table__sort-trigger:active\s*\{[^}]*color:\s*var\(--fit-color-primary-active\)/,
    )
    expect(table).toMatch(
      /\.fit-table__row:active\s*>\s*\.fit-table__cell\s*\{[^}]*background:\s*var\(--fit-state-active-bg\)/,
    )

    const code = cssOf('ui/code-block')
    expect(code).toMatch(/\.fit-code-block__copy:focus-visible\s*\{[^}]*outline:/)
    expect(code).toMatch(/\.fit-code-block__copy:active\s*\{/)

    const breadcrumb = cssOf('ui/breadcrumb')
    expect(breadcrumb).toMatch(
      /\.fit-breadcrumb__link:active\s*\{[^}]*color:\s*var\(--fit-color-primary-active\)/,
    )
  })

  it('AI 组件：Sender 加载 / 禁用 / 错误焦点，BubbleList 回底按钮悬停，Bubble 降级', () => {
    const sender = cssOf('ai/sender')
    expect(sender).toMatch(
      /\.fit-ai-sender\.is-loading\s+\.fit-ai-sender__body\s*\{[^}]*border-color:\s*var\(--fit-color-primary\)/,
    )
    expect(sender).toMatch(
      /\.fit-ai-sender\.is-disabled\s+\.fit-ai-sender__body\s*\{[^}]*background:\s*var\(--fit-color-bg-page\)/,
    )
    expect(sender).toMatch(
      /\.fit-ai-sender\.is-error\s+\.fit-ai-sender__body:focus-within\s*\{[^}]*outline-color:\s*var\(--fit-color-danger\)/,
    )

    const list = cssOf('ai/bubble-list')
    expect(list).toMatch(
      /\.fit-ai-bubble-list__new:hover(?::not\(:disabled\))?\s*\{[^}]*background:\s*var\(--fit-color-primary-hover\)/,
    )
    expect(list).toMatch(
      /\.fit-ai-bubble-list__new:active(?::not\(:disabled\))?\s*\{[^}]*background:\s*var\(--fit-color-primary-active\)/,
    )

    const bubble = cssOf('ai/bubble')
    expect(bubble).toContain('@media (prefers-reduced-motion: reduce)')
    expect(bubble).toMatch(
      /\.fit-ai-bubble__dot,\s*\.fit-ai-bubble__cursor\s*\{[^}]*animation:\s*none/,
    )
  })

  it('Progress：补齐 reduced-motion 降级与动效令牌', () => {
    const progress = cssOf('ui/progress')
    expect(progress).toContain('@media (prefers-reduced-motion: reduce)')
    expect(progress).toMatch(
      /\.fit-progress__inner\.is-striped-flow,\s*\.fit-progress__inner\.is-indeterminate,\s*\.fit-progress__path\.is-indeterminate\s*\{[^}]*animation:\s*none/,
    )
  })
})
