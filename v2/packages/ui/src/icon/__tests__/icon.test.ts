import { afterEach, describe, expect, it, vi } from 'vitest'
import { checkIcon } from '../../../../icons/src/icons/check'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import FitIcon from '../icon.vue'
import { getRegisteredIcon, registerIcons } from '../registry'
import { sanitizeSvgBody } from '../sanitize'
import type { FitIconData } from '../types'

function svg(container: HTMLElement): SVGSVGElement {
  const el = container.querySelector('svg')
  expect(el).not.toBeNull()
  return el as SVGSVGElement
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('sanitizeSvgBody', () => {
  it('解析合法 SVG 片段为元素列表', () => {
    const nodes = sanitizeSvgBody('<path d="M5 12l5 5 9-11"/><circle cx="12" cy="12" r="9"/>')
    expect(nodes).toHaveLength(2)
    expect(nodes[0]?.tagName.toLowerCase()).toBe('path')
    expect(nodes[1]?.tagName.toLowerCase()).toBe('circle')
  })

  it('剔除非白名单元素（script/foreignObject 整棵移除）', () => {
    const nodes = sanitizeSvgBody(
      '<path d="M0 0"/><script>alert(1)</script><foreignObject><div>x</div></foreignObject><g><image href="x"/></g>',
    )
    expect(nodes.map((n) => n.tagName.toLowerCase())).toEqual(['path', 'g'])
    expect(nodes[1]?.children).toHaveLength(0)
  })

  it('剔除非白名单属性（事件处理器/href/style），保留几何与描边属性', () => {
    const nodes = sanitizeSvgBody(
      '<path d="M0 0" fill="none" stroke="currentColor" stroke-width="2" onclick="evil()" style="x" href="y"/>',
    )
    const path = nodes[0] as Element
    expect(path.getAttribute('d')).toBe('M0 0')
    expect(path.getAttribute('stroke')).toBe('currentColor')
    expect(path.getAttribute('stroke-width')).toBe('2')
    expect(path.hasAttribute('onclick')).toBe(false)
    expect(path.hasAttribute('style')).toBe(false)
    expect(path.hasAttribute('href')).toBe(false)
  })

  it('嵌套 g 内元素同样递归清洗', () => {
    const nodes = sanitizeSvgBody(
      '<g stroke="currentColor"><path d="M0 0" onload="evil()"/><script>x</script></g>',
    )
    const g = nodes[0] as Element
    expect(g.children).toHaveLength(1)
    expect(g.children[0]?.hasAttribute('onload')).toBe(false)
  })

  it('非法 XML 返回空列表并告警', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(sanitizeSvgBody('<path d="unclosed')).toEqual([])
    expect(warn).toHaveBeenCalled()
  })
})

describe('registerIcons / getRegisteredIcon', () => {
  it('显式注册后可按名取回', () => {
    const star: FitIconData = { viewBox: '0 0 24 24', body: '<path d="M0 0"/>' }
    registerIcons({ 'test-star': star })
    expect(getRegisteredIcon('test-star')).toBe(star)
  })

  it('未注册名称返回 undefined 并告警', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(getRegisteredIcon('test-never-registered')).toBeUndefined()
    expect(warn).toHaveBeenCalled()
  })

  it('生产环境（DEV=false）未注册名称静默返回 undefined', () => {
    vi.stubEnv('DEV', false)
    try {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
      expect(getRegisteredIcon('test-prod-silent')).toBeUndefined()
      expect(warn).not.toHaveBeenCalled()
    } finally {
      vi.unstubAllEnvs()
    }
  })
})

describe('FitIcon', () => {
  it('icon 对象渲染 svg：默认 size=16、装饰性 aria-hidden、focusable=false', () => {
    const h = mountVapor(FitIcon, { props: { icon: checkIcon } })
    const el = svg(h.container)
    expect(el.classList.contains('fit-icon')).toBe(true)
    expect(el.getAttribute('data-size')).toBe('16')
    expect(el.getAttribute('viewBox')).toBe('0 0 24 24')
    expect(el.getAttribute('aria-hidden')).toBe('true')
    expect(el.getAttribute('focusable')).toBe('false')
    expect(el.querySelector('path')).not.toBeNull()
    h.unmount()
  })

  it('size 属性映射 data-size', async () => {
    const h = mountVapor(FitIcon, { props: { icon: checkIcon, size: 24 } })
    const el = svg(h.container)
    expect(el.getAttribute('data-size')).toBe('24')
    await h.setProps({ size: 14 })
    expect(el.getAttribute('data-size')).toBe('14')
    h.unmount()
  })

  it('label 提供可访问名称：role=img + aria-label，去掉 aria-hidden', async () => {
    const h = mountVapor(FitIcon, { props: { icon: checkIcon, label: '完成' } })
    const el = svg(h.container)
    expect(el.getAttribute('role')).toBe('img')
    expect(el.getAttribute('aria-label')).toBe('完成')
    expect(el.getAttribute('aria-hidden')).toBeNull()
    await h.setProps({ label: undefined })
    expect(el.getAttribute('role')).toBeNull()
    expect(el.getAttribute('aria-hidden')).toBe('true')
    h.unmount()
  })

  it('name 经注册表解析渲染', () => {
    registerIcons({ 'test-check': checkIcon })
    const h = mountVapor(FitIcon, { props: { name: 'test-check' } })
    expect(svg(h.container).querySelector('path')).not.toBeNull()
    h.unmount()
  })

  it('icon 对象优先于 name', () => {
    registerIcons({ 'test-other': { viewBox: '0 0 24 24', body: '<circle cx="1" cy="1" r="1"/>' } })
    const h = mountVapor(FitIcon, { props: { icon: checkIcon, name: 'test-other' } })
    const el = svg(h.container)
    expect(el.querySelector('path')).not.toBeNull()
    expect(el.querySelector('circle')).toBeNull()
    h.unmount()
  })

  it('切换 icon 对象响应式替换内容', async () => {
    const h = mountVapor(FitIcon, { props: { icon: checkIcon } })
    const el = svg(h.container)
    expect(el.querySelector('path')).not.toBeNull()
    await h.setProps({
      icon: { viewBox: '0 0 24 24', body: '<circle cx="12" cy="12" r="9"/>' } satisfies FitIconData,
    })
    expect(el.querySelector('path')).toBeNull()
    expect(el.querySelector('circle')).not.toBeNull()
    h.unmount()
  })

  it('恶意 body 经清洗后不落 DOM', () => {
    const h = mountVapor(FitIcon, {
      props: {
        icon: {
          viewBox: '0 0 24 24',
          body: '<path d="M0 0" onclick="evil()"/><script>alert(1)</script>',
        },
      },
    })
    const el = svg(h.container)
    expect(el.querySelector('script')).toBeNull()
    expect(el.querySelector('path')?.hasAttribute('onclick')).toBe(false)
    h.unmount()
  })

  it('无 icon 且无 name 时渲染空 svg 不抛错', () => {
    const h = mountVapor(FitIcon)
    const el = svg(h.container)
    expect(el.children).toHaveLength(0)
    expect(el.getAttribute('viewBox')).toBe('0 0 24 24')
    h.unmount()
  })
})
