import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createTextNode, template } from 'vue'
import { describe, expect, it } from 'vitest'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import FitSpace from '../space.vue'
import SpaceConditionalHost from './space-conditional-host.vue'
import SpaceReactiveHost from './space-reactive-host.vue'
import SpaceSlotHost from './space-slot-host.vue'

function root(container: HTMLElement): HTMLElement {
  const el = container.querySelector('.fit-space')
  expect(el).not.toBeNull()
  return el as HTMLElement
}

function scope(container: HTMLElement, testid: string): HTMLElement {
  const el = container.querySelector(`[data-testid="${testid}"]`)
  expect(el).not.toBeNull()
  return el as HTMLElement
}

function items(container: HTMLElement): HTMLElement[] {
  return [...container.querySelectorAll<HTMLElement>('.fit-space__item')]
}

function splits(container: HTMLElement): HTMLElement[] {
  return [...container.querySelectorAll<HTMLElement>('.fit-space__split')]
}

describe('FitSpace 基础渲染与属性', () => {
  it('默认渲染：horizontal/md/align-center/justify-start，无 wrap/block/分隔符', () => {
    const h = mountVapor(FitSpace)
    const el = root(h.container)
    expect(el.classList.contains('fit-space--horizontal')).toBe(true)
    expect(el.classList.contains('fit-space--md')).toBe(true)
    expect(el.classList.contains('fit-space--align-center')).toBe(true)
    expect(el.classList.contains('fit-space--justify-start')).toBe(true)
    expect(el.classList.contains('is-wrap')).toBe(false)
    expect(el.classList.contains('is-block')).toBe(false)
    expect(items(h.container)).toHaveLength(0)
    expect(splits(h.container)).toHaveLength(0)
    h.unmount()
  })

  it('direction=vertical：垂直类与默认 align=stretch；显式 align 覆盖', async () => {
    const h = mountVapor(FitSpace, { props: { direction: 'vertical' } })
    const el = root(h.container)
    expect(el.classList.contains('fit-space--vertical')).toBe(true)
    expect(el.classList.contains('fit-space--align-stretch')).toBe(true)
    await h.setProps({ align: 'center' })
    expect(el.classList.contains('fit-space--align-center')).toBe(true)
    expect(el.classList.contains('fit-space--align-stretch')).toBe(false)
    await h.setProps({ direction: 'horizontal', align: undefined })
    expect(el.classList.contains('fit-space--horizontal')).toBe(true)
    expect(el.classList.contains('fit-space--align-center')).toBe(true)
    h.unmount()
  })

  it('size 预设 sm/md/lg 类切换；数值 size 写入 --_fit-space-gap 且移除预设类', async () => {
    const h = mountVapor(FitSpace, { props: { size: 'sm' } })
    const el = root(h.container)
    expect(el.classList.contains('fit-space--sm')).toBe(true)
    await h.setProps({ size: 'lg' })
    expect(el.classList.contains('fit-space--lg')).toBe(true)
    expect(el.classList.contains('fit-space--sm')).toBe(false)
    await h.setProps({ size: 20 })
    expect(el.classList.contains('fit-space--lg')).toBe(false)
    expect(el.classList.contains('fit-space--md')).toBe(false)
    expect(el.style.getPropertyValue('--_fit-space-gap')).toBe('20px')
    await h.setProps({ size: 'md' })
    expect(el.classList.contains('fit-space--md')).toBe(true)
    expect(el.style.getPropertyValue('--_fit-space-gap')).toBe('')
    h.unmount()
  })

  it('size 数值边界：负数钳制为 0，非有限值回退 md', async () => {
    const h = mountVapor(FitSpace, { props: { size: -8 } })
    const el = root(h.container)
    expect(el.style.getPropertyValue('--_fit-space-gap')).toBe('0px')
    await h.setProps({ size: 0 })
    expect(el.style.getPropertyValue('--_fit-space-gap')).toBe('0px')
    await h.setProps({ size: Number.NaN })
    expect(el.classList.contains('fit-space--md')).toBe(true)
    expect(el.style.getPropertyValue('--_fit-space-gap')).toBe('')
    await h.setProps({ size: Number.POSITIVE_INFINITY })
    expect(el.classList.contains('fit-space--md')).toBe(true)
    await h.setProps({ size: 'xl' as never })
    expect(el.classList.contains('fit-space--md')).toBe(true)
    h.unmount()
  })

  it('非法运行时值回退：direction/align/justify 回退默认', () => {
    const h = mountVapor(FitSpace, {
      props: {
        direction: 'diagonal' as never,
        align: 'middle' as never,
        justify: 'left' as never,
      },
    })
    const el = root(h.container)
    expect(el.classList.contains('fit-space--horizontal')).toBe(true)
    expect(el.classList.contains('fit-space--align-center')).toBe(true)
    expect(el.classList.contains('fit-space--justify-start')).toBe(true)
    h.unmount()
  })

  it('wrap / block 状态类切换', async () => {
    const h = mountVapor(FitSpace, { props: { wrap: true, block: true } })
    const el = root(h.container)
    expect(el.classList.contains('is-wrap')).toBe(true)
    expect(el.classList.contains('is-block')).toBe(true)
    await h.setProps({ wrap: false, block: false })
    expect(el.classList.contains('is-wrap')).toBe(false)
    expect(el.classList.contains('is-block')).toBe(false)
    h.unmount()
  })

  it('align 全量值类切换', async () => {
    const h = mountVapor(FitSpace, { props: { align: 'start' } })
    const el = root(h.container)
    for (const value of ['start', 'center', 'end', 'baseline', 'stretch'] as const) {
      await h.setProps({ align: value })
      expect(el.classList.contains(`fit-space--align-${value}`)).toBe(true)
    }
    h.unmount()
  })

  it('justify 全量值类切换', async () => {
    const h = mountVapor(FitSpace, { props: { justify: 'between' } })
    const el = root(h.container)
    for (const value of ['start', 'center', 'end', 'between', 'around', 'evenly'] as const) {
      await h.setProps({ justify: value })
      expect(el.classList.contains(`fit-space--justify-${value}`)).toBe(true)
    }
    h.unmount()
  })

  it('attrs 透传到根节点', () => {
    const h = mountVapor(FitSpace, { attrs: { 'data-testid': 'space-root' } })
    expect(root(h.container).getAttribute('data-testid')).toBe('space-root')
    h.unmount()
  })
})

describe('FitSpace 插槽渲染', () => {
  it('默认插槽多子项：按顺序包裹在 fit-space__item 中', () => {
    const a = template('<span class="a">A</span>')
    const b = template('<span class="b">B</span>')
    const h = mountVapor(FitSpace, { slots: { default: () => [a(), b()] } })
    const list = items(h.container)
    expect(list).toHaveLength(2)
    expect(list[0]!.querySelector('.a')?.textContent).toBe('A')
    expect(list[1]!.querySelector('.b')?.textContent).toBe('B')
    expect(splits(h.container)).toHaveLength(0)
    h.unmount()
  })

  it('文本节点与元素混排：文本节点独立成项，分隔符位于文本与元素之间', () => {
    const span = template('<span class="x">X</span>')
    const h = mountVapor(FitSpace, {
      props: { split: '·' },
      slots: { default: () => [createTextNode('文本一'), span(), createTextNode('文本二')] },
    })
    const list = items(h.container)
    expect(list).toHaveLength(3)
    expect(list[0]!.textContent).toBe('文本一')
    expect(list[1]!.querySelector('.x')?.textContent).toBe('X')
    expect(list[2]!.textContent).toBe('文本二')
    const seps = splits(h.container)
    expect(seps).toHaveLength(2)
    expect(seps[0]!.textContent).toBe('·')
    expect(seps[0]!.getAttribute('aria-hidden')).toBe('true')
    h.unmount()
  })

  it('空插槽：不渲染子项与分隔符', () => {
    const h = mountVapor(FitSpace, { props: { split: '/' } })
    expect(items(h.container)).toHaveLength(0)
    expect(splits(h.container)).toHaveLength(0)
    h.unmount()
  })

  it('单子项：渲染一个子项且不渲染分隔符', () => {
    const h = mountVapor(FitSpace, { props: { split: '/' }, slots: { default: '唯一' } })
    expect(items(h.container)).toHaveLength(1)
    expect(items(h.container)[0]!.textContent).toBe('唯一')
    expect(splits(h.container)).toHaveLength(0)
    h.unmount()
  })

  it('组件子项：渲染组件内容并插入分隔符', () => {
    const h = mountVapor(SpaceSlotHost)
    const space = scope(h.container, 'component')
    const buttons = [...space.querySelectorAll('button')]
    expect(buttons).toHaveLength(2)
    expect(buttons[0]!.textContent).toContain('按钮一')
    expect(buttons[1]!.textContent).toContain('按钮二')
    expect(splits(space)).toHaveLength(1)
    expect(splits(space)[0]!.textContent).toBe('-')
    h.unmount()
  })

  it('条件渲染：v-if 隐藏子项时 item 为空，显示时恢复内容', async () => {
    const h = mountVapor(SpaceConditionalHost)
    const space = scope(h.container, 'conditional')
    expect(items(space)).toHaveLength(3)
    expect(splits(space)).toHaveLength(2)
    expect(items(space)[1]!.matches(':empty')).toBe(false)
    ;(h.container.querySelector('.toggle') as HTMLElement).click()
    await h.rerender()
    expect(items(space)).toHaveLength(3)
    expect(items(space)[1]!.matches(':empty')).toBe(true)
    expect(splits(space)).toHaveLength(2)
    expect(splits(space)[0]!.nextElementSibling).toBe(items(space)[1])
    expect(items(space)[1]!.nextElementSibling).toBe(splits(space)[1])
    ;(h.container.querySelector('.toggle') as HTMLElement).click()
    await h.rerender()
    expect(items(space)[1]!.matches(':empty')).toBe(false)
    expect(items(space)[1]!.textContent).toBe('B')
    h.unmount()
  })

  it('v-for 子项：全部渲染在同一个插槽块内', () => {
    const h = mountVapor(SpaceConditionalHost)
    const space = scope(h.container, 'vfor')
    const rendered = [...space.querySelectorAll('.vfor-item')]
    expect(rendered.map((el) => el.textContent)).toEqual(['甲', '乙', '丙'])
    expect(items(space)).toHaveLength(1)
    h.unmount()
  })

  it('响应式插槽内容：父级 props 更新时子项不重复且内容同步', async () => {
    const h = mountVapor(SpaceReactiveHost, { props: { label: '一', disabled: false } })
    const space = scope(h.container, 'reactive')
    expect(items(space)).toHaveLength(2)
    expect(space.querySelector('button')?.textContent).toBe('一')
    expect(space.querySelector('.reactive-text')?.textContent).toBe('一')
    expect(space.querySelector('.reactive-text')?.getAttribute('title')).toBe('一')
    await h.setProps({ label: '二', disabled: true })
    expect(items(space)).toHaveLength(2)
    expect(space.querySelector('button')?.textContent).toBe('二')
    expect(space.querySelector('button')?.hasAttribute('disabled')).toBe(true)
    expect(space.querySelector('.reactive-text')?.textContent).toBe('二')
    expect(space.querySelector('.reactive-text')?.getAttribute('title')).toBe('二')
    expect(splits(space)).toHaveLength(1)
    h.unmount()
  })

  it('宿主多场景：多子项 / 文本混排 / 空插槽 / 单子项 / split 插槽', () => {
    const h = mountVapor(SpaceSlotHost)
    const multi = scope(h.container, 'multi')
    expect(items(multi)).toHaveLength(3)
    expect(splits(multi)).toHaveLength(2)
    expect(splits(multi).map((el) => el.textContent)).toEqual(['/', '/'])

    const mixed = scope(h.container, 'text-mixed')
    expect(items(mixed)).toHaveLength(3)
    expect(splits(mixed)).toHaveLength(2)
    expect(splits(mixed)[0]!.textContent).toBe('·')

    const empty = scope(h.container, 'empty')
    expect(items(empty)).toHaveLength(0)
    expect(splits(empty)).toHaveLength(0)

    const single = scope(h.container, 'single')
    expect(items(single)).toHaveLength(1)
    expect(splits(single)).toHaveLength(0)

    const splitSlot = scope(h.container, 'split-slot')
    expect(splits(splitSlot)).toHaveLength(1)
    expect(splitSlot.querySelector('.custom-split')?.textContent).toBe('~')
    h.unmount()
  })
})

describe('FitSpace 分隔符', () => {
  it('split 属性：分隔符数量 = 子项数 - 1，文本与 aria-hidden 正确', () => {
    const a = template('<span>A</span>')
    const b = template('<span>B</span>')
    const c = template('<span>C</span>')
    const h = mountVapor(FitSpace, {
      props: { split: '/' },
      slots: { default: () => [a(), b(), c()] },
    })
    const seps = splits(h.container)
    expect(seps).toHaveLength(2)
    expect(seps.map((el) => el.textContent)).toEqual(['/', '/'])
    expect(seps.every((el) => el.getAttribute('aria-hidden') === 'true')).toBe(true)
    h.unmount()
  })

  it('split 动态切换：更新文本，空字符串/undefined 不渲染分隔符', async () => {
    const a = template('<span>A</span>')
    const b = template('<span>B</span>')
    const h = mountVapor(FitSpace, {
      props: { split: '/' },
      slots: { default: () => [a(), b()] },
    })
    expect(splits(h.container)).toHaveLength(1)
    await h.setProps({ split: '|' })
    expect(splits(h.container)[0]!.textContent).toBe('|')
    await h.setProps({ split: '' })
    expect(splits(h.container)).toHaveLength(0)
    await h.setProps({ split: undefined })
    expect(splits(h.container)).toHaveLength(0)
    h.unmount()
  })

  it('split 插槽：自定义分隔符内容覆盖 split 文本', () => {
    const a = template('<span>A</span>')
    const b = template('<span>B</span>')
    const h = mountVapor(FitSpace, {
      props: { split: '/' },
      slots: { default: () => [a(), b()], split: () => createTextNode('~') },
    })
    const seps = splits(h.container)
    expect(seps).toHaveLength(1)
    expect(seps[0]!.textContent).toBe('~')
    expect(seps[0]!.getAttribute('aria-hidden')).toBe('true')
    h.unmount()
  })
})

describe('FitSpace 样式纪律与元数据', () => {
  it('样式纪律：仅引用设计令牌、无硬编码色值、含 reduced-motion 降级', () => {
    const here = dirname(fileURLToPath(import.meta.url))
    const raw = readFileSync(resolve(here, '../style/index.css'), 'utf-8')
    const css = raw.replace(/\/\*[\s\S]*?\*\//g, '')
    expect(css).toContain('.fit-space')
    expect(css).toContain('var(--fit-')
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/)
    expect(css).not.toMatch(/\brgba?\(/)
    expect(css).not.toContain('data-fit-theme')
    expect(css).toContain('@media (prefers-reduced-motion: reduce)')
    expect(css).toMatch(/animation:\s*none|transition:\s*none/)
  })

  it('组件元数据契约：name/dir/category/docs/exports/examples/status', async () => {
    const meta = (await import('../component.meta')).default
    expect(meta).toMatchObject({
      name: 'FitSpace',
      dir: 'space',
      category: 'basic',
      docs: 'components/space',
      exports: ['FitSpace'],
      examples: ['basic', 'features', 'states'],
      status: 'stable',
    })
  })
})
