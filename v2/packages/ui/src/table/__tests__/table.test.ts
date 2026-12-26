import { describe, expect, it, vi } from 'vitest'
import { isReactive, reactive, toRaw } from 'vue'
import type { Block } from 'vue'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import FitTable from '../table.vue'
import ExposeHost from './expose-host.vue'
import type { FitTableColumn, FitTableRow, FitTableSpan } from '../types'

// 迁移基线：specs/migration-inventory.md L43（旧 FTable 21 条用例）。
// 注释「迁移 Txx」逐条对应旧用例；破坏性变更以替代断言覆盖并在报告列明。

const columns: FitTableColumn[] = [
  { key: 'name', label: '姓名', width: 120 },
  { key: 'age', label: '年龄', width: 80 },
  { key: 'address', label: '地址' },
]

const data: FitTableRow[] = [
  { id: 1, name: '张三', age: 25, address: '北京市朝阳区' },
  { id: 2, name: '李四', age: 30, address: '上海市浦东新区' },
  { id: 3, name: '王五', age: 28, address: '广州市天河区' },
]

function rowsOf(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>('.fit-table__row'))
}

function cellsOf(row: HTMLElement): HTMLElement[] {
  return Array.from(row.querySelectorAll<HTMLElement>('td'))
}

function click(node: Element | null): void {
  ;(node as HTMLElement).click()
}

/** 构造作用域插槽内容（元素节点即合法 Block）。 */
function el(tag: string, text: string): Block {
  const node = document.createElement(tag)
  node.textContent = text
  return node as unknown as Block
}

describe('FitTable', () => {
  it('迁移 T01 mount default：fit-table 根节点与默认 md 尺寸', () => {
    const h = mountVapor(FitTable, { props: { data, columns } })
    const root = h.container.querySelector('.fit-table')
    expect(root).not.toBeNull()
    expect(root?.classList.contains('fit-table--md')).toBe(true)
    h.unmount()
  })

  it('迁移 T02 render data：按数据渲染行', () => {
    const h = mountVapor(FitTable, { props: { data, columns } })
    expect(rowsOf(h.container)).toHaveLength(3)
    h.unmount()
  })

  it('迁移 T03 render columns：表头单元格数量与文案', () => {
    const h = mountVapor(FitTable, { props: { data, columns } })
    const headers = h.container.querySelectorAll('.fit-table__header-cell')
    expect(headers).toHaveLength(3)
    expect(headers[0]!.textContent).toBe('姓名')
    expect(headers[1]!.textContent).toBe('年龄')
    expect(headers[2]!.textContent).toBe('地址')
    h.unmount()
  })

  it('迁移 T04 size classes：sm/lg 尺寸类（旧 small/large 改名）', () => {
    const sm = mountVapor(FitTable, { props: { data, columns, size: 'sm' } })
    expect(sm.container.querySelector('.fit-table--sm')).not.toBeNull()
    sm.unmount()
    const lg = mountVapor(FitTable, { props: { data, columns, size: 'lg' } })
    expect(lg.container.querySelector('.fit-table--lg')).not.toBeNull()
    lg.unmount()
  })

  it('迁移 T05 stripe mode：is-striped 根类（条纹由 CSS nth-child 驱动，视觉基准覆盖）', () => {
    const h = mountVapor(FitTable, { props: { data, columns, stripe: true } })
    expect(h.container.querySelector('.fit-table.is-striped')).not.toBeNull()
    h.unmount()
  })

  it('迁移 T06 border mode：is-bordered 根类', () => {
    const h = mountVapor(FitTable, { props: { data, columns, border: true } })
    expect(h.container.querySelector('.fit-table.is-bordered')).not.toBeNull()
    h.unmount()
  })

  it('迁移 T07 fit mode：is-fit 根类（table-layout: fixed 由 CSS 驱动）', () => {
    const h = mountVapor(FitTable, { props: { data, columns, fit: true } })
    expect(h.container.querySelector('.fit-table.is-fit')).not.toBeNull()
    h.unmount()
  })

  it('迁移 T08 highlight current row：点击行加 is-current，未开启时不加', async () => {
    const h = mountVapor(FitTable, { props: { data, columns, highlightCurrentRow: true } })
    click(rowsOf(h.container)[0]!)
    await h.rerender()
    expect(rowsOf(h.container)[0]!.classList.contains('is-current')).toBe(true)
    h.unmount()

    const plain = mountVapor(FitTable, { props: { data, columns } })
    click(rowsOf(plain.container)[0]!)
    await plain.rerender()
    expect(rowsOf(plain.container)[0]!.classList.contains('is-current')).toBe(false)
    plain.unmount()
  })

  it('迁移 T09 sortable column：点击 th 整格 asc → desc → 取消循环，取消不 emit sort（旧契约）', async () => {
    const sortable: FitTableColumn[] = [
      { key: 'name', label: '姓名', sortable: true },
      { key: 'age', label: '年龄', sortable: true },
    ]
    const h = mountVapor(FitTable, { props: { data, columns: sortable } })
    const headers = h.container.querySelectorAll('.fit-table__header-cell')
    expect(headers[1]!.classList.contains('is-sortable')).toBe(true)
    expect(headers[1]!.getAttribute('aria-sort')).toBe('none')

    // 旧 T09 点击 .f-table__header-cell（th 整格）触发排序，新版恢复同一触发区域
    const th = headers[1]!
    click(th)
    await h.rerender()
    expect(h.emitted().sort).toEqual([['age', 'ascending']])
    expect(headers[1]!.getAttribute('aria-sort')).toBe('ascending')
    expect(rowsOf(h.container).map((r) => cellsOf(r)[1]!.textContent)).toEqual(['25', '28', '30'])

    click(th)
    await h.rerender()
    expect(h.emitted().sort).toEqual([
      ['age', 'ascending'],
      ['age', 'descending'],
    ])
    expect(headers[1]!.getAttribute('aria-sort')).toBe('descending')
    expect(rowsOf(h.container).map((r) => cellsOf(r)[1]!.textContent)).toEqual(['30', '28', '25'])

    click(th)
    await h.rerender()
    expect(h.emitted().sort).toHaveLength(2)
    expect(headers[1]!.getAttribute('aria-sort')).toBe('none')
    expect(rowsOf(h.container).map((r) => cellsOf(r)[1]!.textContent)).toEqual(['25', '30', '28'])
    // 其他可排序列保持 none，非排序列不标注 aria-sort
    expect(headers[0]!.getAttribute('aria-sort')).toBe('none')
    h.unmount()

    const plain = mountVapor(FitTable, { props: { data, columns } })
    expect(plain.container.querySelector('th')?.hasAttribute('aria-sort')).toBe(false)
    plain.unmount()
  })

  it('排序触发：th 整格与内部按钮均可触发，单次点击 header-click/sort 各一次（不双发）', async () => {
    const sortable: FitTableColumn[] = [{ key: 'age', label: '年龄', sortable: true }]
    const h = mountVapor(FitTable, { props: { data, columns: sortable } })
    const th = h.container.querySelector<HTMLElement>('.fit-table__header-cell')!
    const trigger = th.querySelector<HTMLElement>('.fit-table__sort-trigger')!

    // 按钮路径（键盘/读屏可达）：stopPropagation 后 th 不再重复触发
    click(trigger)
    await h.rerender()
    expect(h.emitted().sort).toEqual([['age', 'ascending']])
    expect(h.emitted()['header-click']).toHaveLength(1)

    // th 文字区域路径
    click(th)
    await h.rerender()
    expect(h.emitted().sort).toEqual([
      ['age', 'ascending'],
      ['age', 'descending'],
    ])
    expect(h.emitted()['header-click']).toHaveLength(2)

    // 取消排序：不 emit sort，但 header-click 仍单次广播
    click(trigger)
    await h.rerender()
    expect(h.emitted().sort).toHaveLength(2)
    expect(h.emitted()['header-click']).toHaveLength(3)
    expect(th.getAttribute('aria-sort')).toBe('none')
    h.unmount()
  })

  it('迁移 T10 cell align：left/center/right 对齐类', () => {
    const aligned: FitTableColumn[] = [
      { key: 'name', label: '姓名', align: 'left' },
      { key: 'age', label: '年龄', align: 'center' },
      { key: 'address', label: '地址', align: 'right' },
    ]
    const h = mountVapor(FitTable, { props: { data, columns: aligned } })
    const cells = cellsOf(rowsOf(h.container)[0]!)
    expect(cells[0]!.classList.contains('fit-table__cell--left')).toBe(true)
    expect(cells[1]!.classList.contains('fit-table__cell--center')).toBe(true)
    expect(cells[2]!.classList.contains('fit-table__cell--right')).toBe(true)
    h.unmount()
  })

  it('迁移 T11 empty data：空态渲染 FitEmpty 与默认文案', () => {
    const h = mountVapor(FitTable, { props: { data: [], columns } })
    const empty = h.container.querySelector('.fit-table__empty')
    expect(empty).not.toBeNull()
    expect(empty?.textContent).toContain('暂无数据')
    expect(empty?.querySelector('.fit-empty')).not.toBeNull()
    expect(empty?.getAttribute('colspan')).toBe('3')
    h.unmount()
  })

  it('迁移 T12 custom empty text：自定义空态文案', () => {
    const h = mountVapor(FitTable, { props: { data: [], columns, emptyText: '没有数据' } })
    expect(h.container.querySelector('.fit-table__empty')?.textContent).toContain('没有数据')
    h.unmount()
  })

  it('迁移 T13 hide header：showHeader=false 不渲染表头', () => {
    const h = mountVapor(FitTable, { props: { data, columns, showHeader: false } })
    expect(h.container.querySelector('thead')).toBeNull()
    h.unmount()
  })

  it('迁移 T14 maxHeight/height：归一 px 落到根样式', () => {
    const h = mountVapor(FitTable, { props: { data, columns, maxHeight: 200, height: '300px' } })
    const root = h.container.querySelector<HTMLElement>('.fit-table')
    expect(root?.style.maxHeight).toBe('200px')
    expect(root?.style.height).toBe('300px')
    h.unmount()
  })

  it('迁移 T15 row click：row-click(row, index)，行对象保持原始引用', async () => {
    const h = mountVapor(FitTable, { props: { data, columns, rowKey: 'id' } })
    click(rowsOf(h.container)[0]!)
    await h.rerender()
    const events = h.emitted()['row-click']
    expect(events).toHaveLength(1)
    expect(events?.[0]?.[0]).toBe(data[0]!)
    expect(events?.[0]?.[1]).toBe(0)
    h.unmount()
  })

  it('迁移 T16 row dblclick：row-dblclick(row, index)', async () => {
    const h = mountVapor(FitTable, { props: { data, columns } })
    rowsOf(h.container)[1]!.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }))
    await h.rerender()
    const events = h.emitted()['row-dblclick']
    expect(events).toHaveLength(1)
    expect(events?.[0]?.[0]).toBe(data[1]!)
    expect(events?.[0]?.[1]).toBe(1)
    h.unmount()
  })

  it('迁移 T17 cell click：cell-click(row, column, value, event)', async () => {
    const h = mountVapor(FitTable, { props: { data, columns } })
    click(cellsOf(rowsOf(h.container)[0]!)[1]!)
    await h.rerender()
    const events = h.emitted()['cell-click']
    expect(events).toHaveLength(1)
    expect(events?.[0]?.[0]).toBe(data[0]!)
    expect(events?.[0]?.[1]).toBe(columns[1]!)
    expect(events?.[0]?.[2]).toBe(25)
    expect(events?.[0]?.[3]).toBeInstanceOf(MouseEvent)
    h.unmount()
  })

  it('迁移 T18 header click：header-click(column, event)', async () => {
    const h = mountVapor(FitTable, { props: { data, columns } })
    click(h.container.querySelector('.fit-table__header-cell'))
    await h.rerender()
    const events = h.emitted()['header-click']
    expect(events).toHaveLength(1)
    expect(events?.[0]?.[0]).toBe(columns[0]!)
    expect(events?.[0]?.[1]).toBeInstanceOf(MouseEvent)
    h.unmount()
  })

  it('迁移 T19 cell slot → default 插槽（破坏性改名）：作用域 { row, column, index }', () => {
    const h = mountVapor(FitTable, {
      props: { data, columns },
      slots: {
        default: (p?: unknown) => {
          const { row, column, index } = p as {
            row: FitTableRow
            column: FitTableColumn
            index: number
          }
          return el('span', `${String(row[column.key])}#${index}`)
        },
      },
    })
    const span = cellsOf(rowsOf(h.container)[0]!)[0]!.querySelector('span')
    expect(span?.textContent).toBe('张三#0')
    h.unmount()
  })

  it('迁移 T20 header slot：作用域 { column, index }', () => {
    const h = mountVapor(FitTable, {
      props: { data, columns },
      slots: {
        header: (p?: unknown) => {
          const { column, index } = p as { column: FitTableColumn; index: number }
          return el('strong', `${column.label ?? ''}@${index}`)
        },
      },
    })
    const strong = h.container.querySelector('.fit-table__header-cell strong')
    expect(strong?.textContent).toBe('姓名@0')
    h.unmount()
  })

  it('迁移 T21 expose：sort/clearSort/toggleRowSelection/clearSelection/toggleAllSelection/setCurrentRow', async () => {
    const h = mountVapor(ExposeHost)
    const ages = () =>
      rowsOf(h.container).map(
        (r) => cellsOf(r).filter((c) => !c.querySelector('.fit-checkbox'))[1]!.textContent,
      )
    const count = () => h.container.querySelector('.selection-count')?.textContent

    click(h.container.querySelector('.sort-asc'))
    await h.rerender()
    expect(ages()).toEqual(['25', '28', '30'])
    click(h.container.querySelector('.sort-desc'))
    await h.rerender()
    expect(ages()).toEqual(['30', '28', '25'])
    click(h.container.querySelector('.clear-sort'))
    await h.rerender()
    expect(ages()).toEqual(['25', '30', '28'])

    click(h.container.querySelector('.toggle-row'))
    await h.rerender()
    expect(count()).toBe('1')
    click(h.container.querySelector('.toggle-row'))
    await h.rerender()
    expect(count()).toBe('0')
    click(h.container.querySelector('.toggle-all'))
    await h.rerender()
    expect(count()).toBe('3')
    click(h.container.querySelector('.clear-selection'))
    await h.rerender()
    expect(count()).toBe('0')

    click(h.container.querySelector('.set-current'))
    await h.rerender()
    expect(rowsOf(h.container)[1]!.classList.contains('is-current')).toBe(true)
    click(h.container.querySelector('.unset-current'))
    await h.rerender()
    expect(rowsOf(h.container)[1]!.classList.contains('is-current')).toBe(false)
    h.unmount()
  })

  it('选择列（多选）：行勾选 / 表头半选与全选 / select 与 selection-change 事件', async () => {
    const selColumns: FitTableColumn[] = [{ key: 'sel', type: 'selection' }, ...columns]
    const h = mountVapor(FitTable, { props: { data, columns: selColumns, rowKey: 'id' } })
    const headerBox = () => h.container.querySelector('thead .fit-checkbox') as HTMLElement
    const rowBox = (i: number) => rowsOf(h.container)[i]!.querySelector('.fit-checkbox')

    click(rowBox(0))
    await h.rerender()
    expect(h.emitted()['selection-change']).toEqual([[[data[0]!]]])
    expect(h.emitted().select).toEqual([[[data[0]!], data[0]!]])
    expect(headerBox().classList.contains('is-indeterminate')).toBe(true)

    click(rowBox(1))
    click(rowBox(2))
    await h.rerender()
    expect(headerBox().classList.contains('is-checked')).toBe(true)
    expect(headerBox().classList.contains('is-indeterminate')).toBe(false)

    click(headerBox())
    await h.rerender()
    expect(h.emitted()['select-all']?.at(-1)).toEqual([[]])
    expect(headerBox().classList.contains('is-checked')).toBe(false)

    click(headerBox())
    await h.rerender()
    expect(h.emitted()['select-all']?.at(-1)).toEqual([data])
    h.unmount()
  })

  it('选择列 selectable：不可选行禁用且不参与全选', async () => {
    const selColumns: FitTableColumn[] = [
      { key: 'sel', type: 'selection', selectable: (row) => row.id !== 2 },
      ...columns,
    ]
    const h = mountVapor(FitTable, { props: { data, columns: selColumns, rowKey: 'id' } })
    const disabledInput = rowsOf(h.container)[1]!.querySelector<HTMLInputElement>(
      '.fit-checkbox input',
    )
    expect(disabledInput?.disabled).toBe(true)
    click(h.container.querySelector('thead .fit-checkbox'))
    await h.rerender()
    expect(h.emitted()['select-all']?.at(-1)).toEqual([[data[0]!, data[2]!]])
    h.unmount()
  })

  it('选择列（单选 multiple=false）：选中替换且表头无全选', async () => {
    const selColumns: FitTableColumn[] = [
      { key: 'sel', type: 'selection', multiple: false },
      ...columns,
    ]
    const h = mountVapor(FitTable, { props: { data, columns: selColumns, rowKey: 'id' } })
    expect(h.container.querySelector('thead .fit-checkbox')).toBeNull()
    click(rowsOf(h.container)[0]!.querySelector('.fit-checkbox'))
    await h.rerender()
    click(rowsOf(h.container)[2]!.querySelector('.fit-checkbox'))
    await h.rerender()
    expect(h.emitted()['selection-change']?.at(-1)).toEqual([[data[2]!]])
    expect(rowsOf(h.container)[0]!.querySelector('.fit-checkbox.is-checked')).toBeNull()
    expect(rowsOf(h.container)[2]!.querySelector('.fit-checkbox.is-checked')).not.toBeNull()
    h.unmount()
  })

  it('rowKey：选中态按主键匹配，数据重排后保持', async () => {
    const selColumns: FitTableColumn[] = [{ key: 'sel', type: 'selection' }, ...columns]
    const h = mountVapor(FitTable, { props: { data, columns: selColumns, rowKey: 'id' } })
    click(rowsOf(h.container)[0]!.querySelector('.fit-checkbox'))
    await h.rerender()
    await h.setProps({ data: [...data].reverse() })
    const last = rowsOf(h.container)[2]!
    expect(last.textContent).toContain('张三')
    expect(last.querySelector('.fit-checkbox.is-checked')).not.toBeNull()
    h.unmount()
  })

  it('缺省 rowKey：对象身份键兜底 + 开发期告警一次，选中仍可用', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      const selColumns: FitTableColumn[] = [{ key: 'sel', type: 'selection' }, ...columns]
      const h = mountVapor(FitTable, { props: { data, columns: selColumns } })
      expect(warn).toHaveBeenCalledTimes(1)
      expect(warn.mock.calls[0]?.[0]).toContain('[FitTable]')
      click(rowsOf(h.container)[1]!.querySelector('.fit-checkbox'))
      await h.rerender()
      expect(h.emitted()['selection-change']?.at(-1)).toEqual([[data[1]!]])
      await h.setProps({ data: [...data].reverse() })
      expect(rowsOf(h.container)[1]!.querySelector('.fit-checkbox.is-checked')).not.toBeNull()
      expect(warn).toHaveBeenCalledTimes(1)
      h.unmount()
    } finally {
      warn.mockRestore()
    }
  })

  it('spanMethod：rowspan/colspan 合并，0 跨单元格隐藏，每单元格只求值一次（按行缓存）', async () => {
    const spanMethod = vi.fn(
      ({ rowIndex, columnIndex }: { rowIndex: number; columnIndex: number }): FitTableSpan => {
        if (columnIndex === 0) return rowIndex === 0 ? [2, 1] : rowIndex === 1 ? [0, 0] : [1, 1]
        if (rowIndex === 0 && columnIndex === 1) return { rowspan: 1, colspan: 2 }
        if (rowIndex === 0 && columnIndex === 2) return [0, 0]
        return [1, 1]
      },
    )
    const h = mountVapor(FitTable, { props: { data, columns, spanMethod } })
    const rows = rowsOf(h.container)
    expect(cellsOf(rows[0]!)).toHaveLength(2)
    expect(cellsOf(rows[0]!)[0]!.getAttribute('rowspan')).toBe('2')
    expect(cellsOf(rows[0]!)[1]!.getAttribute('colspan')).toBe('2')
    expect(cellsOf(rows[1]!)).toHaveLength(2)
    expect(cellsOf(rows[2]!)).toHaveLength(3)
    // 3 行 × 3 列 = 9 次（每单元格一次），而非旧模板每单元格 4 次调用
    expect(spanMethod).toHaveBeenCalledTimes(9)
    await h.rerender()
    expect(spanMethod).toHaveBeenCalledTimes(9)
    h.unmount()
  })

  it('summary：tfoot 合计行，首列 sumText，其余按 summaryMethod 列索引取值', () => {
    const h = mountVapor(FitTable, {
      props: {
        data,
        columns,
        showSummary: true,
        summaryMethod: () => ['忽略', 83, '—'],
      },
    })
    const foot = h.container.querySelector('tfoot .fit-table__summary-row')
    expect(foot).not.toBeNull()
    const cells = Array.from(foot?.querySelectorAll('td') ?? [])
    expect(cells.map((c) => c.textContent)).toEqual(['合计', '83', '—'])
    h.unmount()

    const empty = mountVapor(FitTable, { props: { data: [], columns, showSummary: true } })
    expect(empty.container.querySelector('tfoot')).toBeNull()
    empty.unmount()
  })

  it('summary 插槽与自定义 sumText', () => {
    const h = mountVapor(FitTable, {
      props: { data, columns, showSummary: true, sumText: '总计' },
      slots: {
        summary: (p?: unknown) => {
          const { column } = p as { column: FitTableColumn }
          return el('em', `S:${column.key}`)
        },
      },
    })
    expect(h.container.querySelector('tfoot em')?.textContent).toBe('S:name')
    h.unmount()
    const plain = mountVapor(FitTable, {
      props: { data, columns, showSummary: true, sumText: '总计' },
    })
    expect(plain.container.querySelector('tfoot td')?.textContent).toBe('总计')
    plain.unmount()
  })

  it('index 序号列：默认 1 起、数字偏移、函数自定义', () => {
    const make = (index?: number | ((i: number) => number)) =>
      mountVapor(FitTable, {
        props: { data, columns: [{ key: 'no', type: 'index', index }, ...columns] },
      })
    const base = make()
    expect(rowsOf(base.container).map((r) => cellsOf(r)[0]!.textContent)).toEqual(['1', '2', '3'])
    base.unmount()
    const offset = make(10)
    expect(rowsOf(offset.container).map((r) => cellsOf(r)[0]!.textContent)).toEqual([
      '10',
      '11',
      '12',
    ])
    offset.unmount()
    const fn = make((i) => (i + 1) * 2)
    expect(rowsOf(fn.container).map((r) => cellsOf(r)[0]!.textContent)).toEqual(['2', '4', '6'])
    fn.unmount()
  })

  it('index 列可经 default 插槽覆盖（恢复旧 cell 插槽契约），fallback 仍为序号', () => {
    const cols: FitTableColumn[] = [{ key: 'no', type: 'index' }, ...columns]
    const h = mountVapor(FitTable, {
      props: { data, columns: cols },
      slots: {
        default: (p?: unknown) => {
          const { row, column, index } = p as {
            row: FitTableRow
            column: FitTableColumn
            index: number
          }
          return column.type === 'index'
            ? el('b', `No.${index + 1}`)
            : el('span', String(row[column.key] ?? ''))
        },
      },
    })
    expect(cellsOf(rowsOf(h.container)[0]!)[0]!.querySelector('b')?.textContent).toBe('No.1')
    expect(cellsOf(rowsOf(h.container)[2]!)[0]!.querySelector('b')?.textContent).toBe('No.3')
    h.unmount()
  })

  it('defaultSort：初始排序生效，prop 变化同步应用', async () => {
    const h = mountVapor(FitTable, {
      props: { data, columns, defaultSort: { prop: 'age', order: 'descending' } },
    })
    expect(rowsOf(h.container).map((r) => cellsOf(r)[1]!.textContent)).toEqual(['30', '28', '25'])
    await h.setProps({ defaultSort: { prop: 'age', order: 'ascending' } })
    expect(rowsOf(h.container).map((r) => cellsOf(r)[1]!.textContent)).toEqual(['25', '28', '30'])
    h.unmount()
  })

  it('排序比较：数字数值比较，非数字按字符串比较', async () => {
    const rows: FitTableRow[] = [{ v: 100 }, { v: 20 }, { v: 3 }]
    const cols: FitTableColumn[] = [{ key: 'v', label: 'V', sortable: true }]
    const h = mountVapor(FitTable, { props: { data: rows, columns: cols } })
    click(h.container.querySelector('.fit-table__sort-trigger'))
    await h.rerender()
    expect(rowsOf(h.container).map((r) => cellsOf(r)[0]!.textContent)).toEqual(['3', '20', '100'])
    h.unmount()

    const strRows: FitTableRow[] = [{ v: 'b' }, { v: 'a' }, { v: 'c' }]
    const s = mountVapor(FitTable, { props: { data: strRows, columns: cols } })
    click(s.container.querySelector('.fit-table__sort-trigger'))
    await s.rerender()
    expect(rowsOf(s.container).map((r) => cellsOf(r)[0]!.textContent)).toEqual(['a', 'b', 'c'])
    s.unmount()
  })

  it('loading：FitLoading 覆盖容器形态与 aria-busy，loadingText 透传', async () => {
    const h = mountVapor(FitTable, {
      props: { data, columns, loading: true, loadingText: '加载中' },
    })
    expect(h.container.querySelector('.fit-loading--cover')).not.toBeNull()
    expect(h.container.querySelector('.fit-loading-container')?.getAttribute('aria-busy')).toBe(
      'true',
    )
    expect(h.container.querySelector('.fit-loading--cover')?.textContent).toContain('加载中')
    await h.setProps({ loading: false })
    expect(h.container.querySelector('.fit-loading--cover')).toBeNull()
    h.unmount()
  })

  it('rowClassName / rowStyle：字符串与函数、对象与函数', () => {
    const h = mountVapor(FitTable, {
      props: {
        data,
        columns,
        rowClassName: ({ rowIndex }: { rowIndex: number }) => (rowIndex === 1 ? 'second-row' : ''),
        rowStyle: { color: 'red' },
      },
    })
    const rows = rowsOf(h.container)
    expect(rows[1]!.classList.contains('second-row')).toBe(true)
    expect(rows[0]!.classList.contains('second-row')).toBe(false)
    expect(rows[0]!.style.color).toBe('red')
    h.unmount()

    const s = mountVapor(FitTable, {
      props: {
        data,
        columns,
        rowClassName: 'fixed-row',
        rowStyle: ({ rowIndex }: { rowIndex: number }) => ({
          fontWeight: rowIndex === 0 ? 700 : 400,
        }),
      },
    })
    expect(rowsOf(s.container)[2]!.classList.contains('fixed-row')).toBe(true)
    expect(rowsOf(s.container)[0]!.style.fontWeight).toBe('700')
    s.unmount()
  })

  it('currentRowKey：受控当前行初始定位与变化跟随', async () => {
    const h = mountVapor(FitTable, {
      props: { data, columns, rowKey: 'id', currentRowKey: 2, highlightCurrentRow: true },
    })
    expect(rowsOf(h.container)[1]!.classList.contains('is-current')).toBe(true)
    await h.setProps({ currentRowKey: 3 })
    expect(rowsOf(h.container)[2]!.classList.contains('is-current')).toBe(true)
    expect(rowsOf(h.container)[1]!.classList.contains('is-current')).toBe(false)
    h.unmount()
  })

  it('row-contextmenu：右键单元格发出 (row, column, event)', async () => {
    const h = mountVapor(FitTable, { props: { data, columns } })
    const event = new MouseEvent('contextmenu', { bubbles: true })
    cellsOf(rowsOf(h.container)[0]!)[2]!.dispatchEvent(event)
    await h.rerender()
    const events = h.emitted()['row-contextmenu']
    expect(events).toHaveLength(1)
    expect(events?.[0]?.[0]).toBe(data[0]!)
    expect(events?.[0]?.[1]).toBe(columns[2]!)
    expect(events?.[0]?.[2]).toBe(event)
    h.unmount()
  })

  it('empty 插槽覆盖默认空态', () => {
    const h = mountVapor(FitTable, { props: { data: [], columns }, slots: { empty: '自定义空态' } })
    const empty = h.container.querySelector('.fit-table__empty')
    expect(empty?.textContent).toContain('自定义空态')
    expect(empty?.querySelector('.fit-empty')).toBeNull()
    h.unmount()
  })

  it('浅响应式纪律：行对象不被深层 reactive 转换，事件载荷为原始引用', async () => {
    const h = mountVapor(FitTable, { props: { data, columns } })
    click(rowsOf(h.container)[0]!)
    await h.rerender()
    const row = h.emitted()['row-click']?.[0]?.[0] as FitTableRow
    expect(isReactive(row)).toBe(false)
    expect(row).toBe(data[0]!)
    expect(isReactive(data[0]!)).toBe(false)
    h.unmount()
  })

  it('浅响应式纪律（reactive 源）：toRaw 剥代理，行/列载荷为原始引用而非深层转换', async () => {
    const rawData: FitTableRow[] = [
      { id: 1, name: '张三', age: 25 },
      { id: 2, name: '李四', age: 30 },
    ]
    const rawColumns: FitTableColumn[] = [{ key: 'name', label: '姓名' }]
    const source = reactive(rawData)
    const sourceColumns = reactive(rawColumns)
    const h = mountVapor(FitTable, {
      props: { data: source, columns: sourceColumns, rowKey: 'id' },
    })
    click(rowsOf(h.container)[0]!)
    await h.rerender()
    const row = h.emitted()['row-click']?.[0]?.[0] as FitTableRow
    expect(row).toBe(toRaw(source[0]!))
    expect(row).toBe(rawData[0]!)
    expect(isReactive(row)).toBe(false)

    click(cellsOf(rowsOf(h.container)[0]!)[0]!)
    await h.rerender()
    const column = h.emitted()['cell-click']?.[0]?.[1] as FitTableColumn
    expect(column).toBe(toRaw(sourceColumns[0]!))
    expect(column).toBe(rawColumns[0]!)
    expect(isReactive(column)).toBe(false)
    h.unmount()
  })

  it('更新范围：选中切换复用 tr 节点；排序仅重排既有 tr 节点', async () => {
    const selColumns: FitTableColumn[] = [
      { key: 'sel', type: 'selection' },
      { key: 'name', label: '姓名' },
      { key: 'age', label: '年龄', sortable: true },
    ]
    const h = mountVapor(FitTable, { props: { data, columns: selColumns, rowKey: 'id' } })
    const before = rowsOf(h.container)
    click(before[0]!.querySelector('.fit-checkbox'))
    await h.rerender()
    const afterSelect = rowsOf(h.container)
    expect(afterSelect[0]!).toBe(before[0]!)
    expect(afterSelect[1]!).toBe(before[1]!)
    expect(afterSelect[2]!).toBe(before[2]!)

    click(h.container.querySelector('.fit-table__sort-trigger'))
    await h.rerender()
    const afterSort = rowsOf(h.container)
    expect(new Set(afterSort)).toEqual(new Set(before))
    expect(afterSort.map((r) => r.textContent)).toEqual(
      [before[0]!, before[2]!, before[1]!].map((r) => r.textContent),
    )
    h.unmount()
  })

  it('列宽：width/minWidth 归一 px 落到 colgroup，auto 布局 th min-width 兜底', () => {
    const cols: FitTableColumn[] = [
      { key: 'name', label: '姓名', width: 120 },
      { key: 'age', label: '年龄', minWidth: 80 },
      { key: 'address', label: '地址', width: '30%' },
    ]
    const h = mountVapor(FitTable, { props: { data, columns: cols } })
    const colEls = Array.from(h.container.querySelectorAll<HTMLElement>('colgroup col'))
    expect(colEls[0]!.style.width).toBe('120px')
    expect(colEls[1]!.style.minWidth).toBe('80px')
    expect(colEls[2]!.style.width).toBe('30%')
    // auto 布局下 col 的 width 仅是建议值，容器收窄时列会被压缩；
    // th 的 min-width 参与列最小宽度计算，保证声明列宽不塌陷（超宽走根滚动）
    const thEls = Array.from(h.container.querySelectorAll<HTMLElement>('thead th'))
    expect(thEls[0]!.style.minWidth).toBe('120px')
    expect(thEls[1]!.style.minWidth).toBe('80px')
    expect(thEls[2]!.style.minWidth).toBe('30%')
    h.unmount()
  })

  it('暗色主题容器下正常渲染', () => {
    const h = mountVapor(FitTable, { props: { data, columns }, theme: 'dark' })
    expect(h.container.getAttribute('data-fit-theme')).toBe('dark')
    expect(rowsOf(h.container)).toHaveLength(3)
    h.unmount()
  })
})
