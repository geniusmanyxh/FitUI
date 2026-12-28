import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import FitTable from '../table.vue'
import ColumnConfigHost from './column-config-host.vue'
import type { FitTableColumn, FitTableRow } from '../types'

const rows: FitTableRow[] = Array.from({ length: 100 }, (_, index) => ({
  id: index + 1,
  name: `行 ${index + 1}`,
  age: 100 - index,
}))
const columns: FitTableColumn[] = [
  { key: 'no', type: 'index', width: 60 },
  { key: 'name', label: '名称', width: 140 },
  { key: 'age', label: '年龄', width: 100, sortable: true },
]

function rowsOf(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>('.fit-table__row'))
}
function cellsOf(row: HTMLElement): HTMLElement[] {
  return Array.from(row.querySelectorAll<HTMLElement>('td'))
}
function click(node: Element | null | undefined): void {
  ;(node as HTMLElement).click()
}
function mockScroll(el: HTMLElement) {
  let value = 0
  Object.defineProperty(el, 'scrollTop', {
    configurable: true,
    get: () => value,
    set: (next: number) => {
      value = next
    },
  })
  return {
    set(next: number) {
      value = next
      el.dispatchEvent(new Event('scroll'))
    },
    get: () => value,
  }
}
function headersOf(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>('thead th'))
}
function headerTexts(container: HTMLElement): string[] {
  return headersOf(container).map((th) => th.textContent?.trim() ?? '')
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('FitTable 虚拟滚动', () => {
  it('仅渲染可视区 + overscan，滚动更新渲染窗口与上下占位高度', async () => {
    const h = mountVapor(FitTable, {
      props: { data: rows, columns, rowKey: 'id', virtual: true, height: 200, rowHeight: 40 },
    })
    const root = h.container.querySelector<HTMLElement>('.fit-table')!
    expect(root.classList.contains('is-virtual')).toBe(true)
    expect(root.style.height).toBe('200px')
    expect(root.style.getPropertyValue('--_fit-table-row-height')).toBe('40px')
    expect(rowsOf(h.container)).toHaveLength(10)
    expect(rowsOf(h.container)[0]!.textContent).toContain('行 1')
    expect(rowsOf(h.container)[9]!.textContent).toContain('行 10')
    expect(h.container.querySelector('.fit-table__spacer-row')).not.toBeNull()
    const bottomSpacer = h.container.querySelectorAll<HTMLElement>('.fit-table__spacer-row td')
    expect(bottomSpacer[0]!.style.height).toBe('3600px')

    const scroll = mockScroll(root)
    scroll.set(1000)
    await h.rerender()
    expect(rowsOf(h.container)).toHaveLength(15)
    expect(rowsOf(h.container)[0]!.textContent).toContain('行 21')
    expect(cellsOf(rowsOf(h.container)[0]!)[0]!.textContent).toBe('21')
    expect(rowsOf(h.container)[14]!.textContent).toContain('行 35')
    const spacers = h.container.querySelectorAll<HTMLElement>('.fit-table__spacer-row td')
    expect(spacers[0]!.style.height).toBe('800px')
    expect(spacers[1]!.style.height).toBe('2600px')

    scroll.set(3800)
    await h.rerender()
    expect(rowsOf(h.container)).toHaveLength(10)
    expect(rowsOf(h.container)[0]!.textContent).toContain('行 91')
    expect(rowsOf(h.container)[9]!.textContent).toContain('行 100')
    expect(h.container.querySelectorAll('.fit-table__spacer-row')).toHaveLength(1)

    scroll.set(99999)
    await h.rerender()
    expect(rowsOf(h.container)).toHaveLength(1)
    expect(rowsOf(h.container)[0]!.textContent).toContain('行 100')
    h.unmount()
  })

  it('maxHeight 同样作为滚动容器；缺省 height/maxHeight 时开发期告警并回退普通渲染', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const ok = mountVapor(FitTable, {
      props: { data: rows, columns, rowKey: 'id', virtual: true, maxHeight: 200 },
    })
    expect(ok.container.querySelector('.fit-table.is-virtual')).not.toBeNull()
    expect(rowsOf(ok.container)).toHaveLength(10)
    ok.unmount()

    const fallback = mountVapor(FitTable, {
      props: { data: rows, columns, rowKey: 'id', virtual: true },
    })
    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn.mock.calls[0]?.[0]).toContain('[FitTable]')
    expect(warn.mock.calls[0]?.[0]).toContain('height')
    expect(fallback.container.querySelector('.fit-table.is-virtual')).toBeNull()
    expect(rowsOf(fallback.container)).toHaveLength(100)
    expect(fallback.container.querySelector('.fit-table__spacer-row')).toBeNull()
    fallback.unmount()
  })

  it('height 为 NaN 或 0px 时视为缺少滚动容器并回退普通渲染', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const nan = mountVapor(FitTable, {
      props: { data: rows, columns, rowKey: 'id', virtual: true, height: Number.NaN },
    })
    expect(nan.container.querySelector('.fit-table.is-virtual')).toBeNull()
    expect(rowsOf(nan.container)).toHaveLength(100)
    nan.unmount()

    const zero = mountVapor(FitTable, {
      props: { data: rows, columns, rowKey: 'id', virtual: true, height: '0px' },
    })
    expect(zero.container.querySelector('.fit-table.is-virtual')).toBeNull()
    expect(rowsOf(zero.container)).toHaveLength(100)
    zero.unmount()
    expect(warn).toHaveBeenCalled()
  })

  it('spanMethod 与不定高展开行回退普通渲染并告警；无展开行时虚拟滚动仍生效', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const span = mountVapor(FitTable, {
      props: {
        data: rows,
        columns,
        rowKey: 'id',
        virtual: true,
        height: 200,
        spanMethod: () => [1, 1],
      },
    })
    expect(warn.mock.calls.some((call) => String(call[0]).includes('spanMethod'))).toBe(true)
    expect(span.container.querySelector('.fit-table.is-virtual')).toBeNull()
    expect(rowsOf(span.container)).toHaveLength(100)
    span.unmount()

    warn.mockClear()
    const expandColumns: FitTableColumn[] = [
      { key: 'expand', type: 'expand', width: 48 },
      ...columns,
    ]
    const expanded = mountVapor(FitTable, {
      props: {
        data: rows,
        columns: expandColumns,
        rowKey: 'id',
        virtual: true,
        height: 200,
        defaultExpandedRowKeys: [1],
      },
    })
    expect(warn.mock.calls.some((call) => String(call[0]).includes('展开行'))).toBe(true)
    expect(expanded.container.querySelector('.fit-table.is-virtual')).toBeNull()
    expect(rowsOf(expanded.container)).toHaveLength(100)
    expect(expanded.container.querySelector('.fit-table__expand-row')).not.toBeNull()
    expanded.unmount()

    warn.mockClear()
    const collapsed = mountVapor(FitTable, {
      props: {
        data: rows,
        columns: expandColumns,
        rowKey: 'id',
        virtual: true,
        height: 200,
      },
    })
    expect(warn).not.toHaveBeenCalled()
    expect(collapsed.container.querySelector('.fit-table.is-virtual')).not.toBeNull()
    expect(rowsOf(collapsed.container)).toHaveLength(10)
    click(rowsOf(collapsed.container)[0]!.querySelector('.fit-table__expand-trigger'))
    await collapsed.rerender()
    expect(warn.mock.calls.some((call) => String(call[0]).includes('展开行'))).toBe(true)
    expect(collapsed.container.querySelector('.fit-table.is-virtual')).toBeNull()
    expect(rowsOf(collapsed.container)).toHaveLength(100)
    collapsed.unmount()
  })

  it('rowHeight 非法值开发期告警并回退默认 44px', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const h = mountVapor(FitTable, {
      props: { data: rows, columns, rowKey: 'id', virtual: true, height: 220, rowHeight: 0 },
    })
    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn.mock.calls[0]?.[0]).toContain('rowHeight')
    const root = h.container.querySelector<HTMLElement>('.fit-table')!
    expect(root.style.getPropertyValue('--_fit-table-row-height')).toBe('44px')
    expect(rowsOf(h.container)).toHaveLength(10)
    h.unmount()
  })

  it('虚拟模式键盘滚动：ArrowDown/ArrowUp/PageDown/PageUp/Home/End，仅根节点聚焦时生效', async () => {
    const h = mountVapor(FitTable, {
      props: { data: rows, columns, rowKey: 'id', virtual: true, height: 200, rowHeight: 40 },
    })
    const root = h.container.querySelector<HTMLElement>('.fit-table')!
    expect(root.getAttribute('tabindex')).toBe('0')
    const scroll = mockScroll(root)
    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
    await h.rerender()
    expect(scroll.get()).toBe(40)
    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'PageDown', bubbles: true }))
    await h.rerender()
    expect(scroll.get()).toBe(200)
    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }))
    await h.rerender()
    expect(scroll.get()).toBe(160)
    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'PageUp', bubbles: true }))
    await h.rerender()
    expect(scroll.get()).toBe(0)
    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }))
    await h.rerender()
    expect(scroll.get()).toBe(3800)
    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }))
    await h.rerender()
    expect(scroll.get()).toBe(0)
    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    await h.rerender()
    expect(scroll.get()).toBe(0)

    // 子元素聚焦时的按键不劫持滚动
    const cell = rowsOf(h.container)[0]!.querySelector<HTMLElement>('.fit-table__cell')!
    cell.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
    await h.rerender()
    expect(scroll.get()).toBe(0)
    h.unmount()
  })

  it('虚拟模式选择与排序正确：选择作用于全量可见行，排序后渲染窗口同步', async () => {
    const selColumns: FitTableColumn[] = [{ key: 'sel', type: 'selection', width: 48 }, ...columns]
    const h = mountVapor(FitTable, {
      props: {
        data: rows,
        columns: selColumns,
        rowKey: 'id',
        virtual: true,
        height: 200,
        rowHeight: 40,
      },
    })
    const root = h.container.querySelector<HTMLElement>('.fit-table')!
    const scroll = mockScroll(root)
    click(rowsOf(h.container)[0]!.querySelector('.fit-checkbox'))
    await h.rerender()
    expect(h.emitted()['selection-change']?.at(-1)).toEqual([[rows[0]!]])
    click(h.container.querySelector('thead .fit-checkbox'))
    await h.rerender()
    const selected = h.emitted()['select-all']?.at(-1)?.[0] as FitTableRow[]
    expect(selected).toHaveLength(100)

    scroll.set(1000)
    await h.rerender()
    expect(rowsOf(h.container)[0]!.textContent).toContain('行 21')
    scroll.set(0)
    await h.rerender()
    const ageTh = h.container.querySelectorAll<HTMLElement>('.fit-table__header-cell')[3]!
    click(ageTh)
    await h.rerender()
    expect(h.emitted()['sort-change']).toEqual([[{ prop: 'age', order: 'ascending' }]])
    expect(rowsOf(h.container)[0]!.textContent).toContain('行 100')
    h.unmount()
  })

  it('虚拟模式固定列与树形数据：固定偏移/类名保持，展开后可见行与占位高度同步', async () => {
    const fixedColumns: FitTableColumn[] = [
      { key: 'sel', type: 'selection', fixed: 'left', width: 48 },
      { key: 'no', type: 'index', fixed: 'left', width: 56 },
      { key: 'name', label: '名称', width: 140 },
      { key: 'age', label: '年龄', width: 100 },
      { key: 'action', label: '操作', fixed: 'right', width: 80 },
    ]
    const fixedRows: FitTableRow[] = rows.map((row) => ({ ...row, action: '编辑' }))
    const h = mountVapor(FitTable, {
      props: {
        data: fixedRows,
        columns: fixedColumns,
        rowKey: 'id',
        virtual: true,
        height: 200,
        rowHeight: 40,
      },
    })
    const ths = headersOf(h.container)
    expect(ths[0]!.classList.contains('is-fixed-left')).toBe(true)
    expect(ths[1]!.style.left).toBe('48px')
    expect(ths[4]!.classList.contains('is-fixed-right')).toBe(true)
    const firstRowCells = cellsOf(rowsOf(h.container)[0]!)
    expect(firstRowCells[0]!.style.left).toBe('0px')
    expect(firstRowCells[1]!.style.left).toBe('48px')
    expect(firstRowCells[4]!.style.right).toBe('0px')
    h.unmount()

    const treeRows: FitTableRow[] = Array.from({ length: 50 }, (_, index) => ({
      id: index + 1,
      name: `节点 ${index + 1}`,
      children: [
        { id: 1000 + index * 2 + 1, name: `子 ${index + 1}-1` },
        { id: 1000 + index * 2 + 2, name: `子 ${index + 1}-2` },
      ],
    }))
    const tree = mountVapor(FitTable, {
      props: {
        data: treeRows,
        columns: [
          { key: 'name', label: '名称', width: 140 },
          { key: 'id', label: 'ID', width: 80 },
        ],
        rowKey: 'id',
        tree: {},
        virtual: true,
        height: 200,
        rowHeight: 40,
      },
    })
    expect(rowsOf(tree.container)).toHaveLength(10)
    click(rowsOf(tree.container)[0]!.querySelector('.fit-table__tree-toggle'))
    await tree.rerender()
    expect(rowsOf(tree.container)[1]!.textContent).toContain('子 1-1')
    const spacers = tree.container.querySelectorAll<HTMLElement>('.fit-table__spacer-row td')
    expect(spacers).toHaveLength(1)
    expect(spacers[0]!.style.height).toBe('1680px')
    tree.unmount()
  })

  it('虚拟模式无表头时仍可测量表体列宽（showHeader=false 分支）', () => {
    const h = mountVapor(FitTable, {
      props: {
        data: rows,
        columns,
        rowKey: 'id',
        virtual: true,
        height: 200,
        showHeader: false,
      },
    })
    expect(rowsOf(h.container)).toHaveLength(10)
    expect(h.container.querySelector('thead')).toBeNull()
    h.unmount()
  })
})

describe('FitTable 列配置', () => {
  const configColumns: FitTableColumn[] = [
    { key: 'id', label: '编号', width: 80 },
    { key: 'name', label: '姓名', width: 120 },
    { key: 'age', label: '年龄', width: 80 },
    { key: 'city', label: '城市', width: 100, hidden: true },
  ]
  const configData: FitTableRow[] = [
    { id: 1, name: '张三', age: 25, city: '北京' },
    { id: 2, name: '李四', age: 30, city: '上海' },
  ]

  it('hidden 列默认不渲染（表头/表体/colgroup/空态 colspan 同步）', () => {
    const h = mountVapor(FitTable, {
      props: { data: configData, columns: configColumns, rowKey: 'id' },
    })
    expect(headerTexts(h.container)).toEqual(['编号', '姓名', '年龄'])
    expect(h.container.querySelectorAll('colgroup col')).toHaveLength(3)
    expect(cellsOf(rowsOf(h.container)[0]!)).toHaveLength(3)
    h.unmount()

    const empty = mountVapor(FitTable, {
      props: { data: [], columns: configColumns, rowKey: 'id' },
    })
    expect(empty.container.querySelector('.fit-table__empty')?.getAttribute('colspan')).toBe('3')
    empty.unmount()
  })

  it('expose setColumnVisible：显示/隐藏切换、幂等、未知 key 忽略', async () => {
    const h = mountVapor(ColumnConfigHost, {
      props: { data: configData, columns: configColumns },
    })
    expect(headerTexts(h.container)).toEqual(['编号', '姓名', '年龄'])
    click(h.container.querySelector('.hide-age'))
    await h.rerender()
    expect(headerTexts(h.container)).toEqual(['编号', '姓名'])
    click(h.container.querySelector('.hide-age'))
    await h.rerender()
    expect(headerTexts(h.container)).toEqual(['编号', '姓名'])
    click(h.container.querySelector('.show-age'))
    await h.rerender()
    expect(headerTexts(h.container)).toEqual(['编号', '姓名', '年龄'])
    click(h.container.querySelector('.hide-missing'))
    await h.rerender()
    expect(headerTexts(h.container)).toEqual(['编号', '姓名', '年龄'])
    click(h.container.querySelector('.show-city'))
    await h.rerender()
    expect(headerTexts(h.container)).toEqual(['编号', '姓名', '年龄', '城市'])
    click(h.container.querySelector('.hide-city'))
    await h.rerender()
    expect(headerTexts(h.container)).toEqual(['编号', '姓名', '年龄'])
    h.unmount()
  })

  it('expose setColumnOrder：按 keys 排序、未列出列追加、未知 key 忽略、恢复默认顺序', async () => {
    const visibleColumns: FitTableColumn[] = configColumns.map((column) => ({
      ...column,
      hidden: false,
    }))
    const h = mountVapor(ColumnConfigHost, {
      props: { data: configData, columns: visibleColumns },
    })
    expect(headerTexts(h.container)).toEqual(['编号', '姓名', '年龄', '城市'])
    click(h.container.querySelector('.order-city-first'))
    await h.rerender()
    expect(headerTexts(h.container)).toEqual(['城市', '姓名', '编号', '年龄'])
    click(h.container.querySelector('.order-default'))
    await h.rerender()
    expect(headerTexts(h.container)).toEqual(['编号', '姓名', '年龄', '城市'])
    click(h.container.querySelector('.order-unknown'))
    await h.rerender()
    expect(headerTexts(h.container)).toEqual(['城市', '编号', '姓名', '年龄'])
    h.unmount()
  })

  it('隐藏列与顺序调整组合：隐藏列保留顺序位置，显示后回到指定位置', async () => {
    const h = mountVapor(ColumnConfigHost, {
      props: { data: configData, columns: configColumns },
    })
    click(h.container.querySelector('.order-city-first'))
    await h.rerender()
    expect(headerTexts(h.container)).toEqual(['姓名', '编号', '年龄'])
    click(h.container.querySelector('.show-city'))
    await h.rerender()
    expect(headerTexts(h.container)).toEqual(['城市', '姓名', '编号', '年龄'])
    h.unmount()
  })

  it('隐藏列后 summaryMethod 与 spanMethod 使用可见列索引', () => {
    const summaryMethod = vi.fn(({ columns: cols }: { columns: FitTableColumn[] }) =>
      cols.map((column) => column.key),
    )
    const spanMethod = vi.fn(
      (_data: {
        row: FitTableRow
        column: FitTableColumn
        rowIndex: number
        columnIndex: number
      }) => [1, 1] as [number, number],
    )
    const h = mountVapor(FitTable, {
      props: {
        data: configData,
        columns: configColumns,
        rowKey: 'id',
        showSummary: true,
        summaryMethod,
        spanMethod,
      },
    })
    expect(summaryMethod).toHaveBeenCalledWith({
      columns: expect.arrayContaining([
        expect.objectContaining({ key: 'id' }),
        expect.objectContaining({ key: 'name' }),
        expect.objectContaining({ key: 'age' }),
      ]),
      data: configData,
    })
    const summaryCols = summaryMethod.mock.calls[0]?.[0]?.columns as FitTableColumn[]
    expect(summaryCols.map((column) => column.key)).toEqual(['id', 'name', 'age'])
    const footCells = Array.from(h.container.querySelectorAll<HTMLElement>('tfoot td'))
    expect(footCells).toHaveLength(3)
    expect(footCells[1]!.textContent).toBe('name')
    expect(footCells[2]!.textContent).toBe('age')
    const spanIndexes = spanMethod.mock.calls.map(
      (call) => (call[0] as { columnIndex: number }).columnIndex,
    )
    expect(new Set(spanIndexes)).toEqual(new Set([0, 1, 2]))
    h.unmount()
  })

  it('隐藏固定列后固定偏移重新计算', async () => {
    const fixedColumns: FitTableColumn[] = [
      { key: 'name', label: '姓名', fixed: 'left', width: 120 },
      { key: 'age', label: '年龄', fixed: 'left', width: 80, hidden: true },
      { key: 'city', label: '城市', width: 200 },
    ]
    const h = mountVapor(ColumnConfigHost, {
      props: { data: configData, columns: fixedColumns },
    })
    expect(headersOf(h.container)[0]!.style.left).toBe('0px')
    expect(headersOf(h.container)[0]!.classList.contains('is-fixed-left-edge')).toBe(true)
    click(h.container.querySelector('.show-age'))
    await h.rerender()
    expect(headersOf(h.container)[1]!.style.left).toBe('120px')
    expect(headersOf(h.container)[0]!.classList.contains('is-fixed-left-edge')).toBe(false)
    expect(headersOf(h.container)[1]!.classList.contains('is-fixed-left-edge')).toBe(true)
    h.unmount()
  })
})

describe('FitTable 虚拟滚动与列配置边界', () => {
  it('虚拟模式空数据渲染空态且无占位行；非虚拟模式根节点键盘事件忽略', async () => {
    const empty = mountVapor(FitTable, {
      props: { data: [], columns, rowKey: 'id', virtual: true, height: 200, rowHeight: 40 },
    })
    expect(empty.container.querySelector('.fit-table.is-virtual')).not.toBeNull()
    expect(empty.container.querySelector('.fit-table__empty')).not.toBeNull()
    expect(empty.container.querySelector('.fit-table__spacer-row')).toBeNull()
    empty.unmount()

    const plain = mountVapor(FitTable, { props: { data: rows, columns, rowKey: 'id' } })
    const root = plain.container.querySelector<HTMLElement>('.fit-table')!
    expect(root.getAttribute('tabindex')).toBeNull()
    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
    await plain.rerender()
    expect(rowsOf(plain.container)).toHaveLength(100)
    plain.unmount()
  })

  it('setColumnOrder 传入当前顺序时幂等不改变渲染', async () => {
    const configData: FitTableRow[] = [
      { id: 1, name: '张三', age: 25, city: '北京' },
      { id: 2, name: '李四', age: 30, city: '上海' },
    ]
    const visibleColumns: FitTableColumn[] = [
      { key: 'id', label: '编号', width: 80 },
      { key: 'name', label: '姓名', width: 120 },
      { key: 'age', label: '年龄', width: 80 },
      { key: 'city', label: '城市', width: 100 },
    ]
    const h = mountVapor(ColumnConfigHost, {
      props: { data: configData, columns: visibleColumns },
    })
    click(h.container.querySelector('.order-default'))
    await h.rerender()
    expect(headerTexts(h.container)).toEqual(['编号', '姓名', '年龄', '城市'])
    click(h.container.querySelector('.order-default'))
    await h.rerender()
    expect(headerTexts(h.container)).toEqual(['编号', '姓名', '年龄', '城市'])
    h.unmount()
  })
})
