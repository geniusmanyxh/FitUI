import { describe, expect, it } from 'vitest'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import FitPagination from '../pagination.vue'
import ExposeHost from './expose-host.vue'

// 迁移基线：specs/migration-inventory.md L44（旧 FPagination 16 条用例）。
// 注释「迁移 Pxx」逐条对应旧用例；破坏性变更以替代断言覆盖并在报告列明。

function itemsOf(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>('.fit-pagination__item'))
}

function click(node: Element | null): void {
  ;(node as HTMLElement).click()
}

function change(node: Element | null): void {
  node?.dispatchEvent(new Event('change', { bubbles: true }))
}

describe('FitPagination', () => {
  it('迁移 P01 mount default：fit-pagination 根节点与默认 md 尺寸（旧 medium 改名）', () => {
    const h = mountVapor(FitPagination, { props: { total: 100 } })
    const root = h.container.querySelector('.fit-pagination')
    expect(root).not.toBeNull()
    expect(root?.classList.contains('fit-pagination--md')).toBe(true)
    h.unmount()
  })

  it('迁移 P02 total display：共 N 条', () => {
    const h = mountVapor(FitPagination, {
      props: { total: 100, layout: ['total', 'prev', 'pager', 'next'] },
    })
    expect(h.container.querySelector('.fit-pagination__total')?.textContent).toBe('共 100 条')
    h.unmount()
  })

  it('迁移 P03 page count calculation：total/pageSize 推算页数', () => {
    const h = mountVapor(FitPagination, {
      props: { total: 100, pageSize: 10, currentPage: 1, pagerCount: 10 },
    })
    expect(itemsOf(h.container)).toHaveLength(10)
    h.unmount()
  })

  it('迁移 P04 current page：is-active 当前页（旧 __item--active 改 is-*）', () => {
    const h = mountVapor(FitPagination, { props: { total: 100, currentPage: 3 } })
    const active = h.container.querySelector('.fit-pagination__item.is-active')
    expect(active?.textContent).toBe('3')
    expect(active?.getAttribute('aria-current')).toBe('page')
    h.unmount()
  })

  it('迁移 P05 prev button：update:currentPage / current-change / prev-click', async () => {
    const h = mountVapor(FitPagination, { props: { total: 100, currentPage: 3 } })
    click(h.container.querySelector('.fit-pagination__prev'))
    await h.rerender()
    expect(h.emitted()['update:currentPage']).toEqual([[2]!])
    expect(h.emitted()['current-change']).toEqual([[2]!])
    expect(h.emitted()['prev-click']).toEqual([[2]!])
    h.unmount()
  })

  it('迁移 P06 next button：update:currentPage / current-change / next-click', async () => {
    const h = mountVapor(FitPagination, { props: { total: 100, currentPage: 3 } })
    click(h.container.querySelector('.fit-pagination__next'))
    await h.rerender()
    expect(h.emitted()['update:currentPage']).toEqual([[4]!])
    expect(h.emitted()['current-change']).toEqual([[4]!])
    expect(h.emitted()['next-click']).toEqual([[4]!])
    h.unmount()
  })

  it('迁移 P07 page click：点击页码发出 update 与 current-change', async () => {
    const h = mountVapor(FitPagination, {
      props: { total: 100, currentPage: 1, pagerCount: 10 },
    })
    click(itemsOf(h.container)[4]!)
    await h.rerender()
    expect(h.emitted()['update:currentPage']).toEqual([[5]!])
    expect(h.emitted()['current-change']).toEqual([[5]!])
    h.unmount()
  })

  it('迁移 P08 size classes：sm/lg 尺寸类（旧 small/large 改名）', () => {
    const sm = mountVapor(FitPagination, { props: { total: 100, size: 'sm' } })
    expect(sm.container.querySelector('.fit-pagination--sm')).not.toBeNull()
    sm.unmount()
    const lg = mountVapor(FitPagination, { props: { total: 100, size: 'lg' } })
    expect(lg.container.querySelector('.fit-pagination--lg')).not.toBeNull()
    lg.unmount()
  })

  it('迁移 P09 disabled state：is-disabled 根类且控件原生禁用、点击不 emit', async () => {
    const h = mountVapor(FitPagination, { props: { total: 100, currentPage: 3, disabled: true } })
    expect(h.container.querySelector('.fit-pagination.is-disabled')).not.toBeNull()
    const prev = h.container.querySelector<HTMLButtonElement>('.fit-pagination__prev')
    expect(prev?.disabled).toBe(true)
    expect(itemsOf(h.container).every((item) => (item as HTMLButtonElement).disabled)).toBe(true)
    expect(h.container.querySelector<HTMLSelectElement>('.fit-pagination__select')?.disabled).toBe(
      true,
    )
    expect(h.container.querySelector<HTMLInputElement>('.fit-pagination__input')?.disabled).toBe(
      true,
    )
    click(prev)
    await h.rerender()
    expect(h.emitted()['current-change']).toBeUndefined()
    h.unmount()
  })

  it('迁移 P10 background mode：is-background 根类', () => {
    const h = mountVapor(FitPagination, { props: { total: 100, background: true } })
    expect(h.container.querySelector('.fit-pagination.is-background')).not.toBeNull()
    h.unmount()
  })

  it('迁移 P11 page size options：切换每页条数发出 update:pageSize 与 size-change', async () => {
    const h = mountVapor(FitPagination, {
      props: { total: 100, pageSize: 10, pageSizeOptions: [10, 20, 30] },
    })
    const select = h.container.querySelector<HTMLSelectElement>('.fit-pagination__select')
    expect(select).not.toBeNull()
    expect(Array.from(select?.options ?? []).map((o) => o.textContent?.trim())).toEqual([
      '10 条/页',
      '20 条/页',
      '30 条/页',
    ])
    select!.value = '20'
    change(select)
    await h.rerender()
    expect(h.emitted()['update:pageSize']).toEqual([[20]!])
    // 旧版契约：size-change 携带变化时当前页，不重置页码
    expect(h.emitted()['size-change']).toEqual([[1, 20]])
    h.unmount()
  })

  it('迁移 P12 jumper：change 提交发出 update:currentPage 与 current-change', async () => {
    const h = mountVapor(FitPagination, {
      props: { total: 100, currentPage: 1, layout: ['total', 'prev', 'pager', 'next', 'jumper'] },
    })
    const input = h.container.querySelector<HTMLInputElement>('.fit-pagination__input')
    expect(input).not.toBeNull()
    input!.value = '5'
    change(input)
    await h.rerender()
    expect(h.emitted()['update:currentPage']?.at(-1)).toEqual([5]!)
    expect(h.emitted()['current-change']?.at(-1)).toEqual([5]!)
    h.unmount()
  })

  it('迁移 P13 custom prev/next slots：prev/next 插槽覆盖默认文案', () => {
    const h = mountVapor(FitPagination, {
      props: { total: 100 },
      slots: { prev: '上一页', next: '下一页' },
    })
    expect(h.container.querySelector('.fit-pagination__prev')?.textContent).toBe('上一页')
    expect(h.container.querySelector('.fit-pagination__next')?.textContent).toBe('下一页')
    h.unmount()
  })

  it('迁移 P14 hide on single page：单页隐藏，未开启时保留', () => {
    const h = mountVapor(FitPagination, {
      props: { total: 5, pageSize: 10, hideOnSinglePage: true },
    })
    expect(h.container.querySelector('.fit-pagination')).toBeNull()
    h.unmount()
    const shown = mountVapor(FitPagination, { props: { total: 5, pageSize: 10 } })
    expect(shown.container.querySelector('.fit-pagination')).not.toBeNull()
    shown.unmount()
  })

  it('迁移 P15 pager count：页码按钮数量不超过 pagerCount', () => {
    const h = mountVapor(FitPagination, { props: { total: 100, pagerCount: 5 } })
    expect(itemsOf(h.container).length).toBeLessThanOrEqual(5)
    h.unmount()
  })

  it('迁移 P16 expose methods：handlePrev / handleNext 驱动受控页码', async () => {
    const h = mountVapor(ExposeHost)
    const page = () => h.container.querySelector('.page')?.textContent
    expect(page()).toBe('3')
    click(h.container.querySelector('.prev'))
    await h.rerender()
    expect(page()).toBe('2')
    click(h.container.querySelector('.next'))
    await h.rerender()
    expect(page()).toBe('3')
    h.unmount()
  })

  it('nav 语义：nav 根节点 + 默认/自定义 aria-label', () => {
    const h = mountVapor(FitPagination, { props: { total: 100 } })
    const root = h.container.querySelector('.fit-pagination')
    expect(root?.tagName).toBe('NAV')
    expect(root?.getAttribute('aria-label')).toBe('分页')
    h.unmount()
    const custom = mountVapor(FitPagination, { props: { total: 100, ariaLabel: '列表分页' } })
    expect(custom.container.querySelector('nav')?.getAttribute('aria-label')).toBe('列表分页')
    custom.unmount()
  })

  it('layout 顺序渲染（较旧版改进）：按数组顺序输出部件', () => {
    const h = mountVapor(FitPagination, {
      props: { total: 100, layout: ['total', 'next', 'prev'] },
    })
    const root = h.container.querySelector('.fit-pagination')
    const classes = Array.from(root?.children ?? []).map((node) => node.className)
    expect(classes).toEqual([
      'fit-pagination__total',
      'fit-pagination__next',
      'fit-pagination__prev',
    ])
    h.unmount()
  })

  it('pageCount prop 生效（较旧版改进）：显式页数优先于 total 推算', () => {
    const h = mountVapor(FitPagination, { props: { total: 1000, pageSize: 10, pageCount: 4 } })
    expect(itemsOf(h.container)).toHaveLength(4)
    h.unmount()
  })

  it('滑窗折叠：头部/中部/尾部窗口位置（无省略号，旧版契约）', () => {
    const texts = (container: HTMLElement) => itemsOf(container).map((item) => item.textContent)
    const head = mountVapor(FitPagination, {
      props: { total: 100, pagerCount: 5, currentPage: 1 },
    })
    expect(texts(head.container)).toEqual(['1', '2', '3', '4', '5'])
    head.unmount()
    const mid = mountVapor(FitPagination, {
      props: { total: 100, pagerCount: 5, currentPage: 5 },
    })
    expect(texts(mid.container)).toEqual(['4', '5', '6', '7', '8'])
    mid.unmount()
    const tail = mountVapor(FitPagination, {
      props: { total: 100, pagerCount: 5, currentPage: 10 },
    })
    expect(texts(tail.container)).toEqual(['6', '7', '8', '9', '10'])
    tail.unmount()
  })

  it('边界禁用：首页 prev 禁用、末页 next 禁用，页码 aria-label', () => {
    const first = mountVapor(FitPagination, { props: { total: 100, currentPage: 1 } })
    expect(
      first.container.querySelector<HTMLButtonElement>('.fit-pagination__prev')?.disabled,
    ).toBe(true)
    expect(
      first.container.querySelector<HTMLButtonElement>('.fit-pagination__next')?.disabled,
    ).toBe(false)
    expect(itemsOf(first.container)[0]!.getAttribute('aria-label')).toBe('第 1 页')
    first.unmount()
    const last = mountVapor(FitPagination, { props: { total: 100, currentPage: 10 } })
    expect(last.container.querySelector<HTMLButtonElement>('.fit-pagination__next')?.disabled).toBe(
      true,
    )
    last.unmount()
  })

  it('点击当前页不 emit（旧版契约）', async () => {
    const h = mountVapor(FitPagination, { props: { total: 100, currentPage: 3 } })
    click(h.container.querySelector('.fit-pagination__item.is-active'))
    await h.rerender()
    expect(h.emitted()['update:currentPage']).toBeUndefined()
    expect(h.emitted()['current-change']).toBeUndefined()
    h.unmount()
  })

  it('jumper 钳制与提交：越界收敛、非法输入回退、同页仍 emit（旧版契约）', async () => {
    const h = mountVapor(FitPagination, { props: { total: 100, currentPage: 3 } })
    const input = h.container.querySelector<HTMLInputElement>('.fit-pagination__input')!
    input.value = '999'
    change(input)
    await h.rerender()
    expect(h.emitted()['current-change']?.at(-1)).toEqual([10]!)
    expect(input.value).toBe('10')
    input.value = '0'
    change(input)
    await h.rerender()
    expect(h.emitted()['current-change']?.at(-1)).toEqual([1]!)
    input.value = '3'
    change(input)
    await h.rerender()
    expect(h.emitted()['current-change']?.at(-1)).toEqual([3]!)
    h.unmount()
  })

  it('jumper Enter 不双发：keydown 不直接 emit，仅原生 change 提交一次', async () => {
    const h = mountVapor(FitPagination, { props: { total: 100, currentPage: 3 } })
    const input = h.container.querySelector<HTMLInputElement>('.fit-pagination__input')!
    input.value = '5'
    // 真实浏览器 Enter 由原生 change 提交；组件不再绑定 keydown.enter，避免双发
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    await h.rerender()
    expect(h.emitted()['current-change']).toBeUndefined()
    change(input)
    await h.rerender()
    expect(h.emitted()['current-change']).toEqual([[5]])
    h.unmount()
  })

  it('jumper/sizes 无障碍名称与输入约束', () => {
    const h = mountVapor(FitPagination, { props: { total: 100, currentPage: 2 } })
    const input = h.container.querySelector<HTMLInputElement>('.fit-pagination__input')
    expect(input?.getAttribute('aria-label')).toBe('前往页码')
    expect(input?.type).toBe('number')
    expect(input?.min).toBe('1')
    expect(input?.max).toBe('10')
    expect(input?.value).toBe('2')
    expect(h.container.querySelector('.fit-pagination__select')?.getAttribute('aria-label')).toBe(
      '每页条数',
    )
    h.unmount()
  })

  it('prevText/nextText 自定义文案与按钮 aria-label', () => {
    const h = mountVapor(FitPagination, { props: { total: 100, prevText: '前', nextText: '后' } })
    const prev = h.container.querySelector('.fit-pagination__prev')
    const next = h.container.querySelector('.fit-pagination__next')
    expect(prev?.textContent).toBe('前')
    expect(next?.textContent).toBe('后')
    expect(prev?.getAttribute('aria-label')).toBe('上一页')
    expect(next?.getAttribute('aria-label')).toBe('下一页')
    h.unmount()
  })

  it('受控回流：setProps 更新 currentPage 后窗口与 aria-current 跟随', async () => {
    const h = mountVapor(FitPagination, { props: { total: 100, pagerCount: 5, currentPage: 1 } })
    await h.setProps({ currentPage: 6 })
    expect(itemsOf(h.container).map((item) => item.textContent)).toEqual(['5', '6', '7', '8', '9'])
    expect(h.container.querySelector('.fit-pagination__item.is-active')?.textContent).toBe('6')
    h.unmount()
  })

  it('暗色主题容器下正常渲染', () => {
    const h = mountVapor(FitPagination, { props: { total: 100 }, theme: 'dark' })
    expect(h.container.getAttribute('data-fit-theme')).toBe('dark')
    expect(itemsOf(h.container).length).toBeGreaterThan(0)
    h.unmount()
  })
})
