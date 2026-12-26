import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import FitSkeleton from '../skeleton.vue'
import FitSkeletonItem from '../skeleton-item.vue'

const variants = ['text', 'image', 'circle', 'rect', 'button', 'p', 'h1', 'h3', 'caption'] as const

/** 计算色值的 alpha 分量：支持 color(srgb r g b / a)、rgba()、rgb()、transparent。 */
function alphaOf(color: string): number {
  if (color === '' || color === 'transparent') return 0
  const slash = /\/\s*([\d.]+)\s*\)/.exec(color)
  if (slash?.[1] !== undefined) return Number(slash[1])
  const rgba = /^rgba?\(([^)]+)\)$/.exec(color)
  if (rgba?.[1] !== undefined) {
    const parts = rgba[1].split(',').map((part) => part.trim())
    return parts.length === 4 ? Number(parts[3]) : 1
  }
  return 1
}

describe('FitSkeletonItem', () => {
  it('默认渲染：fit-skeleton-item 根节点与 text 变体', () => {
    const h = mountVapor(FitSkeletonItem)
    const el = h.container.querySelector('.fit-skeleton-item')
    expect(el).not.toBeNull()
    expect(el?.classList.contains('fit-skeleton-item--text')).toBe(true)
    h.unmount()
  })

  it('全部 9 种 variant 修饰类', async () => {
    const h = mountVapor(FitSkeletonItem)
    const el = h.container.querySelector('.fit-skeleton-item') as HTMLElement
    for (const variant of variants) {
      await h.setProps({ variant })
      expect(el.classList.contains(`fit-skeleton-item--${variant}`)).toBe(true)
    }
    h.unmount()
  })

  it('width / height 数字转 px，字符串原样透传', async () => {
    const h = mountVapor(FitSkeletonItem, { props: { width: 120, height: 40 } })
    const el = h.container.querySelector('.fit-skeleton-item') as HTMLElement
    expect(el.style.width).toBe('120px')
    expect(el.style.height).toBe('40px')
    await h.setProps({ width: '60%', height: '2em' })
    expect(el.style.width).toBe('60%')
    expect(el.style.height).toBe('2em')
    h.unmount()
  })

  it('未设置宽高时不输出内联尺寸', () => {
    const h = mountVapor(FitSkeletonItem)
    const el = h.container.querySelector('.fit-skeleton-item') as HTMLElement
    expect(el.style.width).toBe('')
    expect(el.style.height).toBe('')
    h.unmount()
  })
})

// MAJOR-1 回归：独立使用（无 FitSkeleton 祖先）时占位底色/圆角必须可见。
// jsdom 31 支持 var() 与 color-mix() 计算，故直接断言真实计算样式。
describe('FitSkeletonItem 样式可见性（真实 tokens + 组件 CSS）', () => {
  let styleEl: HTMLStyleElement

  beforeAll(() => {
    // vitest root = 仓库根工作区，以 cwd 解析跨平台路径
    const read = (rel: string) => readFileSync(resolve(process.cwd(), rel), 'utf-8')
    styleEl = document.createElement('style')
    styleEl.textContent = [
      read('packages/theme/src/styles/primitive.css'),
      read('packages/theme/src/styles/semantic.css'),
      read('packages/ui/src/skeleton/style/index.css'),
    ].join('\n')
    document.head.appendChild(styleEl)
  })

  afterAll(() => {
    styleEl.remove()
  })

  it('独立使用时计算背景非透明、圆角非零（明暗两套）', () => {
    for (const theme of ['light', 'dark'] as const) {
      const h = mountVapor(FitSkeletonItem, { theme })
      const el = h.container.querySelector('.fit-skeleton-item') as HTMLElement
      const style = getComputedStyle(el)
      expect(alphaOf(style.backgroundColor)).toBeGreaterThan(0)
      expect(Number.parseFloat(style.borderTopLeftRadius)).toBeGreaterThan(0)
      h.unmount()
    }
  })

  it('嵌套在 FitSkeleton 内时激活态底色不变（与非激活独立态不同）', () => {
    const nested = mountVapor(FitSkeleton, { props: { active: true } })
    const nestedItem = nested.container.querySelector('.fit-skeleton-item') as HTMLElement
    const nestedAlpha = alphaOf(getComputedStyle(nestedItem).backgroundColor)

    const standalone = mountVapor(FitSkeletonItem)
    const standaloneItem = standalone.container.querySelector('.fit-skeleton-item') as HTMLElement
    const standaloneAlpha = alphaOf(getComputedStyle(standaloneItem).backgroundColor)

    expect(nestedAlpha).toBeGreaterThan(standaloneAlpha)
    expect(standaloneAlpha).toBeGreaterThan(0)
    nested.unmount()
    standalone.unmount()
  })
})
