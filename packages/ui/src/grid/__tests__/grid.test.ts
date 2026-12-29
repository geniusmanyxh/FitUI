import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { template } from 'vue'
import { describe, expect, it } from 'vitest'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import FitGrid from '../grid.vue'
import FitGridItem from '../grid-item.vue'
import GridConditionalHost from './grid-conditional-host.vue'
import GridReactiveHost from './grid-reactive-host.vue'
import GridSlotHost from './grid-slot-host.vue'

function gridRoot(container: HTMLElement): HTMLElement {
  const el = container.querySelector('.fit-grid')
  expect(el).not.toBeNull()
  return el as HTMLElement
}

function itemRoot(container: HTMLElement): HTMLElement {
  const el = container.querySelector('.fit-grid-item')
  expect(el).not.toBeNull()
  return el as HTMLElement
}

function scope(container: HTMLElement, testid: string): HTMLElement {
  const el = container.querySelector(`[data-testid="${testid}"]`)
  expect(el).not.toBeNull()
  return el as HTMLElement
}

function items(container: HTMLElement): HTMLElement[] {
  return [...container.querySelectorAll<HTMLElement>('.fit-grid-item')]
}

describe('FitGrid 基础渲染与属性', () => {
  it('默认渲染：12 列、md 行列间距类，无内联 gap 变量与子项', () => {
    const h = mountVapor(FitGrid)
    const el = gridRoot(h.container)
    expect(el.classList.contains('fit-grid--cols-12')).toBe(true)
    expect(el.classList.contains('fit-grid--row-gap-md')).toBe(true)
    expect(el.classList.contains('fit-grid--column-gap-md')).toBe(true)
    expect(el.style.getPropertyValue('--_fit-grid-row-gap')).toBe('')
    expect(el.style.getPropertyValue('--_fit-grid-column-gap')).toBe('')
    expect(items(h.container)).toHaveLength(0)
    h.unmount()
  })

  it('cols 数值：类切换、取整与钳制、非法值回退', async () => {
    const h = mountVapor(FitGrid, { props: { cols: 4 } })
    const el = gridRoot(h.container)
    expect(el.classList.contains('fit-grid--cols-4')).toBe(true)
    await h.setProps({ cols: 6 })
    expect(el.classList.contains('fit-grid--cols-6')).toBe(true)
    expect(el.classList.contains('fit-grid--cols-4')).toBe(false)
    await h.setProps({ cols: 0 })
    expect(el.classList.contains('fit-grid--cols-1')).toBe(true)
    await h.setProps({ cols: 30 })
    expect(el.classList.contains('fit-grid--cols-24')).toBe(true)
    await h.setProps({ cols: 3.6 })
    expect(el.classList.contains('fit-grid--cols-4')).toBe(true)
    await h.setProps({ cols: Number.NaN })
    expect(el.classList.contains('fit-grid--cols-12')).toBe(true)
    await h.setProps({ cols: '4' as never })
    expect([...el.classList].some((name) => name.startsWith('fit-grid--cols-'))).toBe(false)
    await h.setProps({ cols: null as never })
    expect([...el.classList].some((name) => name.startsWith('fit-grid--cols-'))).toBe(false)
    h.unmount()
  })

  it('cols 响应式对象：base 与 sm/md/lg/xl 类映射、部分键与非法值回退', async () => {
    const h = mountVapor(FitGrid, {
      props: { cols: { base: 1, sm: 2, md: 3, lg: 4, xl: 6 } },
    })
    const el = gridRoot(h.container)
    for (const name of [
      'fit-grid--cols-1',
      'fit-grid--cols-sm-2',
      'fit-grid--cols-md-3',
      'fit-grid--cols-lg-4',
      'fit-grid--cols-xl-6',
    ]) {
      expect(el.classList.contains(name), name).toBe(true)
    }
    await h.setProps({ cols: { md: 4 } })
    expect(el.classList.contains('fit-grid--cols-md-4')).toBe(true)
    expect(el.classList.contains('fit-grid--cols-1')).toBe(false)
    expect(el.classList.contains('fit-grid--cols-sm-2')).toBe(false)
    await h.setProps({ cols: {} })
    expect([...el.classList].some((name) => name.startsWith('fit-grid--cols-'))).toBe(false)
    await h.setProps({
      cols: { base: 0, md: 30, lg: Number.NaN, xl: 'bad' as never },
    })
    expect(el.classList.contains('fit-grid--cols-1')).toBe(true)
    expect(el.classList.contains('fit-grid--cols-md-24')).toBe(true)
    expect(el.classList.contains('fit-grid--cols-lg-12')).toBe(true)
    expect(el.classList.contains('fit-grid--cols-xl-12')).toBe(true)
    await h.setProps({ cols: 5 })
    expect(el.classList.contains('fit-grid--cols-5')).toBe(true)
    expect(el.classList.contains('fit-grid--cols-md-24')).toBe(false)
    expect(el.classList.contains('fit-grid--cols-xl-12')).toBe(false)
    h.unmount()
  })

  it('gap 预设：sm/md/lg 行列间距类切换', async () => {
    const h = mountVapor(FitGrid, { props: { gap: 'sm' } })
    const el = gridRoot(h.container)
    expect(el.classList.contains('fit-grid--row-gap-sm')).toBe(true)
    expect(el.classList.contains('fit-grid--column-gap-sm')).toBe(true)
    await h.setProps({ gap: 'lg' })
    expect(el.classList.contains('fit-grid--row-gap-lg')).toBe(true)
    expect(el.classList.contains('fit-grid--column-gap-lg')).toBe(true)
    expect(el.classList.contains('fit-grid--row-gap-sm')).toBe(false)
    await h.setProps({ gap: 'md' })
    expect(el.classList.contains('fit-grid--row-gap-md')).toBe(true)
    expect(el.classList.contains('fit-grid--column-gap-md')).toBe(true)
    h.unmount()
  })

  it('gap 数值与边界：内联 CSS 变量、负数钳制、非法值回退 md', async () => {
    const h = mountVapor(FitGrid, { props: { gap: 20 } })
    const el = gridRoot(h.container)
    expect(el.style.getPropertyValue('--_fit-grid-row-gap')).toBe('20px')
    expect(el.style.getPropertyValue('--_fit-grid-column-gap')).toBe('20px')
    expect([...el.classList].some((name) => name.includes('-gap-'))).toBe(false)
    await h.setProps({ gap: -8 })
    expect(el.style.getPropertyValue('--_fit-grid-row-gap')).toBe('0px')
    expect(el.style.getPropertyValue('--_fit-grid-column-gap')).toBe('0px')
    await h.setProps({ gap: 0 })
    expect(el.style.getPropertyValue('--_fit-grid-row-gap')).toBe('0px')
    await h.setProps({ gap: Number.NaN })
    expect(el.classList.contains('fit-grid--row-gap-md')).toBe(true)
    expect(el.style.getPropertyValue('--_fit-grid-row-gap')).toBe('')
    await h.setProps({ gap: Number.POSITIVE_INFINITY })
    expect(el.classList.contains('fit-grid--row-gap-md')).toBe(true)
    await h.setProps({ gap: 'xl' as never })
    expect(el.classList.contains('fit-grid--row-gap-md')).toBe(true)
    await h.setProps({ gap: 'sm' })
    expect(el.classList.contains('fit-grid--row-gap-sm')).toBe(true)
    expect(el.style.getPropertyValue('--_fit-grid-row-gap')).toBe('')
    h.unmount()
  })

  it('rowGap / columnGap 独立覆盖 gap，支持预设与数值混用', async () => {
    const h = mountVapor(FitGrid, { props: { gap: 'sm', rowGap: 'lg' } })
    const el = gridRoot(h.container)
    expect(el.classList.contains('fit-grid--row-gap-lg')).toBe(true)
    expect(el.classList.contains('fit-grid--column-gap-sm')).toBe(true)
    await h.setProps({ columnGap: 24 })
    expect(el.classList.contains('fit-grid--column-gap-sm')).toBe(false)
    expect(el.style.getPropertyValue('--_fit-grid-column-gap')).toBe('24px')
    expect(el.classList.contains('fit-grid--row-gap-lg')).toBe(true)
    await h.setProps({ rowGap: 16 })
    expect(el.style.getPropertyValue('--_fit-grid-row-gap')).toBe('16px')
    expect(el.classList.contains('fit-grid--row-gap-lg')).toBe(false)
    await h.setProps({ gap: 20, rowGap: 'sm', columnGap: undefined })
    expect(el.classList.contains('fit-grid--row-gap-sm')).toBe(true)
    expect(el.style.getPropertyValue('--_fit-grid-row-gap')).toBe('')
    expect(el.style.getPropertyValue('--_fit-grid-column-gap')).toBe('20px')
    await h.setProps({ gap: 'md', rowGap: 'bad' as never, columnGap: 'bad' as never })
    expect(el.classList.contains('fit-grid--row-gap-md')).toBe(true)
    expect(el.classList.contains('fit-grid--column-gap-md')).toBe(true)
    expect(el.style.getPropertyValue('--_fit-grid-row-gap')).toBe('')
    expect(el.style.getPropertyValue('--_fit-grid-column-gap')).toBe('')
    h.unmount()
  })

  it('attrs 透传到根节点并合并 class / style', () => {
    const h = mountVapor(FitGrid, {
      attrs: {
        'data-testid': 'grid-root',
        'aria-label': '栅格容器',
        class: 'custom-grid',
        style: 'margin-top: 8px',
      },
    })
    const el = gridRoot(h.container)
    expect(el.getAttribute('data-testid')).toBe('grid-root')
    expect(el.getAttribute('aria-label')).toBe('栅格容器')
    expect(el.classList.contains('fit-grid')).toBe(true)
    expect(el.classList.contains('custom-grid')).toBe(true)
    expect(el.style.marginTop).toBe('8px')
    h.unmount()
  })
})

describe('FitGridItem 基础渲染与属性', () => {
  it('默认渲染：span 1、offset 0 类，无内联样式', () => {
    const h = mountVapor(FitGridItem)
    const el = itemRoot(h.container)
    expect(el.classList.contains('fit-grid-item--span-1')).toBe(true)
    expect(el.classList.contains('fit-grid-item--offset-0')).toBe(true)
    expect(el.getAttribute('style')).toBeNull()
    h.unmount()
  })

  it('span 数值：类切换、取整与钳制、非法值回退', async () => {
    const h = mountVapor(FitGridItem, { props: { span: 6 } })
    const el = itemRoot(h.container)
    expect(el.classList.contains('fit-grid-item--span-6')).toBe(true)
    await h.setProps({ span: 4 })
    expect(el.classList.contains('fit-grid-item--span-4')).toBe(true)
    expect(el.classList.contains('fit-grid-item--span-6')).toBe(false)
    await h.setProps({ span: 0 })
    expect(el.classList.contains('fit-grid-item--span-1')).toBe(true)
    await h.setProps({ span: 30 })
    expect(el.classList.contains('fit-grid-item--span-24')).toBe(true)
    await h.setProps({ span: 2.6 })
    expect(el.classList.contains('fit-grid-item--span-3')).toBe(true)
    await h.setProps({ span: Number.NaN })
    expect(el.classList.contains('fit-grid-item--span-1')).toBe(true)
    await h.setProps({ span: '6' as never })
    expect([...el.classList].some((name) => name.startsWith('fit-grid-item--span-'))).toBe(false)
    await h.setProps({ span: null as never })
    expect([...el.classList].some((name) => name.startsWith('fit-grid-item--span-'))).toBe(false)
    h.unmount()
  })

  it('span 响应式对象：base 与断点类映射、部分键与非法值回退', async () => {
    const h = mountVapor(FitGridItem, {
      props: { span: { base: 12, sm: 6, md: 4, lg: 3, xl: 2 } },
    })
    const el = itemRoot(h.container)
    for (const name of [
      'fit-grid-item--span-12',
      'fit-grid-item--span-sm-6',
      'fit-grid-item--span-md-4',
      'fit-grid-item--span-lg-3',
      'fit-grid-item--span-xl-2',
    ]) {
      expect(el.classList.contains(name), name).toBe(true)
    }
    await h.setProps({ span: { md: 6 } })
    expect(el.classList.contains('fit-grid-item--span-md-6')).toBe(true)
    expect(el.classList.contains('fit-grid-item--span-12')).toBe(false)
    await h.setProps({ span: {} })
    expect([...el.classList].some((name) => name.startsWith('fit-grid-item--span-'))).toBe(false)
    await h.setProps({ span: { base: 0, md: 30, lg: Number.NaN, xl: 'bad' as never } })
    expect(el.classList.contains('fit-grid-item--span-1')).toBe(true)
    expect(el.classList.contains('fit-grid-item--span-md-24')).toBe(true)
    expect(el.classList.contains('fit-grid-item--span-lg-1')).toBe(true)
    expect(el.classList.contains('fit-grid-item--span-xl-1')).toBe(true)
    await h.setProps({ span: 5 })
    expect(el.classList.contains('fit-grid-item--span-5')).toBe(true)
    expect(el.classList.contains('fit-grid-item--span-md-24')).toBe(false)
    expect(el.classList.contains('fit-grid-item--span-xl-1')).toBe(false)
    h.unmount()
  })

  it('offset 数值：类切换、钳制与非法值回退', async () => {
    const h = mountVapor(FitGridItem, { props: { offset: 2 } })
    const el = itemRoot(h.container)
    expect(el.classList.contains('fit-grid-item--offset-2')).toBe(true)
    await h.setProps({ offset: 0 })
    expect(el.classList.contains('fit-grid-item--offset-0')).toBe(true)
    await h.setProps({ offset: -3 })
    expect(el.classList.contains('fit-grid-item--offset-0')).toBe(true)
    await h.setProps({ offset: 30 })
    expect(el.classList.contains('fit-grid-item--offset-23')).toBe(true)
    await h.setProps({ offset: 2.4 })
    expect(el.classList.contains('fit-grid-item--offset-2')).toBe(true)
    await h.setProps({ offset: Number.NaN })
    expect(el.classList.contains('fit-grid-item--offset-0')).toBe(true)
    await h.setProps({ offset: '2' as never })
    expect([...el.classList].some((name) => name.startsWith('fit-grid-item--offset-'))).toBe(false)
    await h.setProps({ offset: null as never })
    expect([...el.classList].some((name) => name.startsWith('fit-grid-item--offset-'))).toBe(false)
    h.unmount()
  })

  it('offset 响应式对象：base 与断点类映射、部分键与非法值回退', async () => {
    const h = mountVapor(FitGridItem, {
      props: { offset: { base: 0, sm: 1, md: 2, lg: 3, xl: 4 } },
    })
    const el = itemRoot(h.container)
    for (const name of [
      'fit-grid-item--offset-0',
      'fit-grid-item--offset-sm-1',
      'fit-grid-item--offset-md-2',
      'fit-grid-item--offset-lg-3',
      'fit-grid-item--offset-xl-4',
    ]) {
      expect(el.classList.contains(name), name).toBe(true)
    }
    await h.setProps({ offset: { md: 2 } })
    expect(el.classList.contains('fit-grid-item--offset-md-2')).toBe(true)
    expect(el.classList.contains('fit-grid-item--offset-0')).toBe(false)
    await h.setProps({ offset: {} })
    expect([...el.classList].some((name) => name.startsWith('fit-grid-item--offset-'))).toBe(false)
    await h.setProps({ offset: { base: -1, md: 30, lg: Number.NaN, xl: 'bad' as never } })
    expect(el.classList.contains('fit-grid-item--offset-0')).toBe(true)
    expect(el.classList.contains('fit-grid-item--offset-md-23')).toBe(true)
    expect(el.classList.contains('fit-grid-item--offset-lg-0')).toBe(true)
    expect(el.classList.contains('fit-grid-item--offset-xl-0')).toBe(true)
    await h.setProps({ offset: 3 })
    expect(el.classList.contains('fit-grid-item--offset-3')).toBe(true)
    expect(el.classList.contains('fit-grid-item--offset-md-23')).toBe(false)
    expect(el.classList.contains('fit-grid-item--offset-xl-0')).toBe(false)
    h.unmount()
  })

  it('attrs 透传到根节点，独立使用可渲染插槽内容', () => {
    const span = template('<span class="standalone">独立</span>')
    const h = mountVapor(FitGridItem, {
      props: { span: 6, offset: 1 },
      attrs: { 'data-testid': 'item-root', class: 'custom-item' },
      slots: { default: () => span() },
    })
    const el = itemRoot(h.container)
    expect(el.getAttribute('data-testid')).toBe('item-root')
    expect(el.classList.contains('fit-grid-item')).toBe(true)
    expect(el.classList.contains('custom-item')).toBe(true)
    expect(el.classList.contains('fit-grid-item--span-6')).toBe(true)
    expect(el.classList.contains('fit-grid-item--offset-1')).toBe(true)
    expect(el.querySelector('.standalone')?.textContent).toBe('独立')
    h.unmount()
  })
})

describe('FitGrid / FitGridItem 插槽渲染', () => {
  it('默认插槽多子项：FitGridItem 按顺序渲染', () => {
    const h = mountVapor(GridSlotHost)
    const multi = scope(h.container, 'multi')
    const list = items(multi)
    expect(list).toHaveLength(3)
    expect(list[0]!.querySelector('.item-a')?.textContent).toBe('A')
    expect(list[1]!.querySelector('.item-b')?.textContent).toBe('B')
    expect(list[2]!.querySelector('.item-c')?.textContent).toBe('C')
    expect(multi.classList.contains('fit-grid--cols-3')).toBe(true)
    expect(multi.classList.contains('fit-grid--row-gap-sm')).toBe(true)
    h.unmount()
  })

  it('文本节点与元素混排：文本节点与元素均为栅格子项', () => {
    const h = mountVapor(GridSlotHost)
    const mixed = scope(h.container, 'text-mixed')
    expect(mixed.textContent).toContain('文本一')
    expect(mixed.querySelector('.item-x')?.textContent).toBe('X')
    expect(mixed.childNodes).toHaveLength(2)
    h.unmount()
  })

  it('空插槽与单子项：空栅格无子项，单子项正常渲染', () => {
    const h = mountVapor(GridSlotHost)
    const empty = scope(h.container, 'empty')
    expect(empty.childNodes).toHaveLength(0)
    expect(items(empty)).toHaveLength(0)
    const single = scope(h.container, 'single')
    expect(items(single)).toHaveLength(1)
    expect(single.querySelector('.only')?.textContent).toBe('唯一')
    h.unmount()
  })

  it('嵌套栅格：外层 FitGridItem 内渲染内层 FitGrid 与 FitGridItem', () => {
    const h = mountVapor(GridSlotHost)
    const nested = scope(h.container, 'nested')
    const outerItems = [...nested.children].filter((el) => el.classList.contains('fit-grid-item'))
    expect(outerItems).toHaveLength(2)
    const outer = scope(h.container, 'nested-outer')
    const inner = scope(h.container, 'nested-inner')
    expect(outer.contains(inner)).toBe(true)
    expect(inner.classList.contains('fit-grid--cols-2')).toBe(true)
    expect(items(inner)).toHaveLength(2)
    expect(inner.querySelector('.nested-a')?.textContent).toBe('A')
    expect(inner.querySelector('.nested-b')?.textContent).toBe('B')
    expect(nested.querySelector('.nested-c')?.textContent).toBe('C')
    h.unmount()
  })

  it('v-for 子项：全部渲染为 FitGridItem', () => {
    const h = mountVapor(GridSlotHost)
    const vfor = scope(h.container, 'vfor')
    const rendered = [...vfor.querySelectorAll('.vfor-item')]
    expect(rendered.map((el) => el.textContent)).toEqual(['甲', '乙', '丙'])
    expect(items(vfor)).toHaveLength(3)
    h.unmount()
  })

  it('组件子项：FitGridItem 内渲染 FitButton 组件', () => {
    const h = mountVapor(GridSlotHost)
    const component = scope(h.container, 'component')
    const buttons = [...component.querySelectorAll('button')]
    expect(buttons).toHaveLength(2)
    expect(buttons[0]!.textContent).toContain('按钮一')
    expect(buttons[1]!.textContent).toContain('按钮二')
    h.unmount()
  })

  it('条件渲染：v-if 隐藏子项后移除，恢复后重新渲染', async () => {
    const h = mountVapor(GridConditionalHost)
    const conditional = scope(h.container, 'conditional')
    expect(items(conditional)).toHaveLength(3)
    expect(conditional.querySelector('.item-b')?.textContent).toBe('B')
    ;(h.container.querySelector('.toggle') as HTMLElement).click()
    await h.rerender()
    expect(items(conditional)).toHaveLength(2)
    expect(conditional.querySelector('.item-b')).toBeNull()
    expect(conditional.querySelector('.item-a')?.textContent).toBe('A')
    expect(conditional.querySelector('.item-c')?.textContent).toBe('C')
    ;(h.container.querySelector('.toggle') as HTMLElement).click()
    await h.rerender()
    expect(items(conditional)).toHaveLength(3)
    expect(conditional.querySelector('.item-b')?.textContent).toBe('B')
    h.unmount()
  })

  it('响应式插槽内容：父级 props 更新时子项不重复且内容与类名同步', async () => {
    const h = mountVapor(GridReactiveHost, { props: { label: '一', cols: 2, span: 1 } })
    const reactive = scope(h.container, 'reactive')
    expect(items(reactive)).toHaveLength(2)
    expect(reactive.classList.contains('fit-grid--cols-2')).toBe(true)
    expect(reactive.querySelector('.reactive-text')?.textContent).toBe('一')
    expect(reactive.querySelector('.reactive-text')?.getAttribute('title')).toBe('一')
    await h.setProps({ label: '二', cols: 3, span: 2 })
    expect(items(reactive)).toHaveLength(2)
    expect(reactive.classList.contains('fit-grid--cols-3')).toBe(true)
    expect(reactive.classList.contains('fit-grid--cols-2')).toBe(false)
    const first = scope(h.container, 'reactive-item')
    expect(first.classList.contains('fit-grid-item--span-2')).toBe(true)
    expect(reactive.querySelector('.reactive-text')?.textContent).toBe('二')
    expect(reactive.querySelector('.reactive-text')?.getAttribute('title')).toBe('二')
    h.unmount()
  })
})

describe('FitGrid / FitGridItem 样式纪律与元数据', () => {
  it('样式纪律：仅引用设计令牌、无硬编码色值、含断点媒体查询与 reduced-motion 降级', () => {
    const here = dirname(fileURLToPath(import.meta.url))
    const raw = readFileSync(resolve(here, '../style/index.css'), 'utf-8')
    const css = raw.replace(/\/\*[\s\S]*?\*\//g, '')
    expect(css).toContain('.fit-grid')
    expect(css).toContain('.fit-grid-item')
    expect(css).toContain('var(--fit-')
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/)
    expect(css).not.toMatch(/\brgba?\(/)
    expect(css).not.toContain('data-fit-theme')
    expect(css).toContain('grid-template-columns: repeat(var(--_fit-grid-cols), minmax(0, 1fr))')
    expect(css).toContain('grid-column-start: var(--_fit-grid-item-start)')
    expect(css).toContain('grid-column-end: span var(--_fit-grid-item-span)')
    expect(css).toContain('--fit-space-8')
    expect(css).toContain('--fit-space-12')
    expect(css).toContain('--fit-space-16')
    for (const width of ['640px', '768px', '1024px', '1280px']) {
      expect(css, width).toContain(`@media (min-width: ${width})`)
    }
    expect(css).toContain('@media (prefers-reduced-motion: reduce)')
    expect(css).toMatch(/animation:\s*none|transition:\s*none/)
  })

  it('组件元数据契约：name/dir/category/docs/exports/examples/status', async () => {
    const meta = (await import('../component.meta')).default
    expect(meta).toMatchObject({
      name: 'FitGrid',
      dir: 'grid',
      category: 'basic',
      docs: 'components/grid',
      exports: ['FitGrid', 'FitGridItem'],
      examples: ['basic', 'features', 'states'],
      status: 'stable',
    })
  })
})
