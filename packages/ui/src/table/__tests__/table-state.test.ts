import { describe, expect, it, vi } from 'vitest'
import { isReactive } from 'vue'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import FitTable from '../table.vue'
import StateHost from './state-host.vue'
import TableExtraHost from './table-extra-host.vue'
import type { FitTableColumn, FitTableRow } from '../types'

// U04 状态管理回归：当前行按稳定行键管理、选中集合按行键索引、浅响应式数据契约。
const columns: FitTableColumn[] = [
  { key: 'name', label: '姓名', width: 120 },
  { key: 'age', label: '年龄', width: 80 },
  { key: 'address', label: '地址' },
]
const selectionColumns: FitTableColumn[] = [{ key: 'sel', type: 'selection' }, ...columns]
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

function click(node: Element | null | undefined): void {
  ;(node as HTMLElement).click()
}

function isCurrent(row: HTMLElement): boolean {
  return row.classList.contains('is-current')
}

function isChecked(row: HTMLElement): boolean {
  return row.querySelector('.fit-checkbox.is-checked') !== null
}

function headerBox(container: HTMLElement): HTMLElement {
  return container.querySelector('thead .fit-checkbox') as HTMLElement
}

describe('FitTable 当前行管理（4.1）', () => {
  it('受控 currentRowKey：同主键数据刷新后保持高亮，点击事件返回新对象', async () => {
    const h = mountVapor(FitTable, {
      props: { data, columns, rowKey: 'id', currentRowKey: 2, highlightCurrentRow: true },
    })
    expect(isCurrent(rowsOf(h.container)[1]!)).toBe(true)
    const refreshed = data.map((row) => ({ ...row, name: `${String(row.name)}*` }))
    await h.setProps({ data: refreshed })
    expect(rowsOf(h.container)[1]!.textContent).toContain('李四*')
    expect(isCurrent(rowsOf(h.container)[1]!)).toBe(true)
    click(rowsOf(h.container)[1]!)
    await h.rerender()
    expect(h.emitted()['row-click']?.[0]?.[0]).toBe(refreshed[1]!)
    h.unmount()
  })

  it('受控 currentRowKey：异步加载（初始空数据）后定位当前行', async () => {
    const h = mountVapor(FitTable, {
      props: { data: [], columns, rowKey: 'id', currentRowKey: 2, highlightCurrentRow: true },
    })
    expect(rowsOf(h.container)).toHaveLength(0)
    expect(h.container.querySelector('.is-current')).toBeNull()
    await h.setProps({ data })
    expect(rowsOf(h.container)).toHaveLength(3)
    expect(isCurrent(rowsOf(h.container)[1]!)).toBe(true)
    h.unmount()
  })

  it('受控 currentRowKey：主键不存在不显示；数据清空不显示；主键重新出现恢复', async () => {
    const h = mountVapor(FitTable, {
      props: { data, columns, rowKey: 'id', currentRowKey: 99, highlightCurrentRow: true },
    })
    expect(h.container.querySelector('.is-current')).toBeNull()
    await h.setProps({ currentRowKey: 2 })
    expect(isCurrent(rowsOf(h.container)[1]!)).toBe(true)
    await h.setProps({ data: [] })
    expect(h.container.querySelector('.is-current')).toBeNull()
    await h.setProps({ data: data.map((row) => ({ ...row })) })
    expect(isCurrent(rowsOf(h.container)[1]!)).toBe(true)
    await h.setProps({ currentRowKey: 99 })
    expect(h.container.querySelector('.is-current')).toBeNull()
    await h.setProps({ currentRowKey: 2 })
    expect(isCurrent(rowsOf(h.container)[1]!)).toBe(true)
    h.unmount()
  })

  it('受控 currentRowKey 优先：点击其他行与 setCurrentRow 不覆盖受控高亮', async () => {
    const h = mountVapor(StateHost, {
      props: { data, columns, rowKey: 'id', currentRowKey: 2, highlightCurrentRow: true },
    })
    expect(isCurrent(rowsOf(h.container)[1]!)).toBe(true)
    click(rowsOf(h.container)[0]!)
    await h.rerender()
    expect(isCurrent(rowsOf(h.container)[0]!)).toBe(false)
    expect(isCurrent(rowsOf(h.container)[1]!)).toBe(true)
    click(h.container.querySelector('.set-current-first'))
    await h.rerender()
    expect(isCurrent(rowsOf(h.container)[0]!)).toBe(false)
    expect(isCurrent(rowsOf(h.container)[1]!)).toBe(true)
    click(h.container.querySelector('.set-current-null'))
    await h.rerender()
    expect(isCurrent(rowsOf(h.container)[1]!)).toBe(true)
    h.unmount()
  })

  it('非受控：点击行高亮，同主键刷新保持，数据清空后恢复，setCurrentRow 生效', async () => {
    const h = mountVapor(StateHost, {
      props: { data, columns, rowKey: 'id', highlightCurrentRow: true },
    })
    click(rowsOf(h.container)[1]!)
    await h.rerender()
    expect(isCurrent(rowsOf(h.container)[1]!)).toBe(true)
    click(h.container.querySelector('.refresh-same-keys'))
    await h.rerender()
    expect(rowsOf(h.container)[1]!.textContent).toContain('李四*')
    expect(isCurrent(rowsOf(h.container)[1]!)).toBe(true)
    click(h.container.querySelector('.clear-rows'))
    await h.rerender()
    expect(rowsOf(h.container)).toHaveLength(0)
    click(h.container.querySelector('.reload-rows'))
    await h.rerender()
    expect(rowsOf(h.container)).toHaveLength(3)
    expect(isCurrent(rowsOf(h.container)[1]!)).toBe(true)
    click(h.container.querySelector('.set-current-first'))
    await h.rerender()
    expect(isCurrent(rowsOf(h.container)[0]!)).toBe(true)
    expect(isCurrent(rowsOf(h.container)[1]!)).toBe(false)
    click(h.container.querySelector('.set-current-null'))
    await h.rerender()
    expect(h.container.querySelector('.is-current')).toBeNull()
    h.unmount()
  })

  it('受控 currentRowKey：排序后高亮跟随主键所在行', async () => {
    const sortColumns: FitTableColumn[] = [
      { key: 'name', label: '姓名' },
      { key: 'age', label: '年龄', sortable: true },
    ]
    const h = mountVapor(FitTable, {
      props: {
        data,
        columns: sortColumns,
        rowKey: 'id',
        currentRowKey: 2,
        highlightCurrentRow: true,
      },
    })
    expect(isCurrent(rowsOf(h.container)[1]!)).toBe(true)
    click(h.container.querySelector('.fit-table__sort-trigger'))
    await h.rerender()
    expect(rowsOf(h.container)[2]!.textContent).toContain('李四')
    expect(isCurrent(rowsOf(h.container)[2]!)).toBe(true)
    h.unmount()
  })

  it('未提供 rowKey：WeakMap 对象身份键 + 开发期警告一次，同对象保持、新对象不匹配', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      const h = mountVapor(FitTable, { props: { data, columns, highlightCurrentRow: true } })
      expect(warn).toHaveBeenCalledTimes(1)
      expect(warn.mock.calls[0]?.[0]).toContain('[FitTable]')
      click(rowsOf(h.container)[0]!)
      await h.rerender()
      expect(isCurrent(rowsOf(h.container)[0]!)).toBe(true)
      await h.setProps({ data: [...data].reverse() })
      expect(isCurrent(rowsOf(h.container)[2]!)).toBe(true)
      await h.setProps({ data: data.map((row) => ({ ...row })) })
      expect(h.container.querySelector('.is-current')).toBeNull()
      expect(warn).toHaveBeenCalledTimes(1)
      h.unmount()
    } finally {
      warn.mockRestore()
    }
  })

  it('highlightCurrentRow=false：受控与非受控均不显示 is-current', async () => {
    const controlled = mountVapor(FitTable, {
      props: { data, columns, rowKey: 'id', currentRowKey: 2 },
    })
    expect(controlled.container.querySelector('.is-current')).toBeNull()
    controlled.unmount()
    const plain = mountVapor(FitTable, { props: { data, columns, rowKey: 'id' } })
    click(rowsOf(plain.container)[0]!)
    await plain.rerender()
    expect(plain.container.querySelector('.is-current')).toBeNull()
    plain.unmount()
  })
})

describe('FitTable 选中集合管理（4.2）', () => {
  it('重复选中同一行仅保留一条记录且不重复发事件；重复取消第二次不触发事件', async () => {
    const h = mountVapor(StateHost, { props: { data, columns: selectionColumns, rowKey: 'id' } })
    click(h.container.querySelector('.toggle-first-true'))
    await h.rerender()
    expect(h.emitted()['selection-change']).toEqual([[[data[0]!]]])
    expect(h.emitted().select).toEqual([[[data[0]!], data[0]!]])
    click(h.container.querySelector('.toggle-first-true'))
    await h.rerender()
    expect(h.emitted()['selection-change']).toHaveLength(1)
    expect(h.emitted().select).toHaveLength(1)
    expect(isChecked(rowsOf(h.container)[0]!)).toBe(true)
    click(h.container.querySelector('.toggle-first-false'))
    await h.rerender()
    expect(h.emitted()['selection-change']).toHaveLength(2)
    expect(h.emitted()['selection-change']?.[1]).toEqual([[]])
    expect(h.emitted().select).toHaveLength(2)
    expect(isChecked(rowsOf(h.container)[0]!)).toBe(false)
    click(h.container.querySelector('.toggle-first-false'))
    await h.rerender()
    expect(h.emitted()['selection-change']).toHaveLength(2)
    expect(h.emitted().select).toHaveLength(2)
    h.unmount()
  })

  it('toggleRowSelection 缺省取反：选中后再次调用取消，集合为空', async () => {
    const h = mountVapor(StateHost, { props: { data, columns: selectionColumns, rowKey: 'id' } })
    click(h.container.querySelector('.toggle-first'))
    await h.rerender()
    expect(h.emitted()['selection-change']).toEqual([[[data[0]!]]])
    click(h.container.querySelector('.toggle-first'))
    await h.rerender()
    expect(h.emitted()['selection-change']?.[1]).toEqual([[]])
    h.unmount()
  })

  it('同主键数据刷新：静默更新选中引用（不重复发事件），后续事件返回最新对象', async () => {
    const h = mountVapor(StateHost, { props: { data, columns: selectionColumns, rowKey: 'id' } })
    click(h.container.querySelector('.toggle-first-true'))
    await h.rerender()
    expect(h.emitted()['selection-change']).toHaveLength(1)
    click(h.container.querySelector('.refresh-same-keys'))
    await h.rerender()
    const latest = h.emitted()['rows-change']?.[0]?.[0] as FitTableRow[]
    expect(rowsOf(h.container)[0]!.textContent).toContain('张三*')
    expect(isChecked(rowsOf(h.container)[0]!)).toBe(true)
    expect(h.emitted()['selection-change']).toHaveLength(1)
    expect(h.emitted().select).toHaveLength(1)
    click(h.container.querySelector('.toggle-first-true'))
    await h.rerender()
    expect(h.emitted()['selection-change']).toHaveLength(1)
    click(h.container.querySelector('.toggle-second-true'))
    await h.rerender()
    const changes = h.emitted()['selection-change']!
    expect(changes).toHaveLength(2)
    expect(changes[1]?.[0]).toEqual([latest[0]!, latest[1]!])
    expect((changes[1]![0] as FitTableRow[])[0]).toBe(latest[0]!)
    expect((changes[1]![0] as FitTableRow[])[1]).toBe(latest[1]!)
    expect(isReactive(latest[0]!)).toBe(false)
    click(h.container.querySelector('.toggle-original-first-false'))
    await h.rerender()
    const changesAfter = h.emitted()['selection-change']!
    expect(changesAfter).toHaveLength(3)
    expect(changesAfter[2]?.[0]).toEqual([latest[1]!])
    expect((changesAfter[2]![0] as FitTableRow[])[0]).toBe(latest[1]!)
    const selects = h.emitted().select!
    expect(selects).toHaveLength(3)
    expect(selects[2]?.[1]).toBe(latest[0]!)
    expect(isChecked(rowsOf(h.container)[0]!)).toBe(false)
    expect(isChecked(rowsOf(h.container)[1]!)).toBe(true)
    h.unmount()
  })

  it('全选事件载荷返回最新原始对象引用', async () => {
    const h = mountVapor(StateHost, { props: { data, columns: selectionColumns, rowKey: 'id' } })
    click(h.container.querySelector('.refresh-same-keys'))
    await h.rerender()
    const latest = h.emitted()['rows-change']?.[0]?.[0] as FitTableRow[]
    click(h.container.querySelector('.toggle-all'))
    await h.rerender()
    const selectAll = h.emitted()['select-all']!
    expect(selectAll).toHaveLength(1)
    expect(selectAll[0]?.[0]).toEqual([latest[0]!, latest[1]!, latest[2]!])
    expect((selectAll[0]![0] as FitTableRow[])[0]).toBe(latest[0]!)
    h.unmount()
  })

  it('跨页选择：切换分页保留其他页选中；当前页全选合并；当前页取消全选保留其他页', async () => {
    const page1 = data.slice(0, 2)
    const page2 = [data[2]!, { id: 4, name: '赵六', age: 22, address: '成都市' }]
    const h = mountVapor(FitTable, {
      props: { data: page1, columns: selectionColumns, rowKey: 'id' },
    })
    click(rowsOf(h.container)[0]!.querySelector('.fit-checkbox'))
    await h.rerender()
    expect(h.emitted()['selection-change']).toEqual([[[page1[0]!]]])
    await h.setProps({ data: page2 })
    expect(h.emitted()['selection-change']).toHaveLength(1)
    expect(headerBox(h.container).classList.contains('is-checked')).toBe(false)
    expect(headerBox(h.container).classList.contains('is-indeterminate')).toBe(false)
    click(headerBox(h.container))
    await h.rerender()
    expect(h.emitted()['select-all']?.at(-1)).toEqual([[page1[0]!, page2[0]!, page2[1]!]])
    expect(headerBox(h.container).classList.contains('is-checked')).toBe(true)
    await h.setProps({ data: page1 })
    expect(isChecked(rowsOf(h.container)[0]!)).toBe(true)
    expect(isChecked(rowsOf(h.container)[1]!)).toBe(false)
    expect(headerBox(h.container).classList.contains('is-indeterminate')).toBe(true)
    click(headerBox(h.container))
    await h.rerender()
    expect(h.emitted()['select-all']?.at(-1)).toEqual([
      [page1[0]!, page2[0]!, page2[1]!, page1[1]!],
    ])
    click(headerBox(h.container))
    await h.rerender()
    expect(h.emitted()['select-all']?.at(-1)).toEqual([[page2[0]!, page2[1]!]])
    expect(isChecked(rowsOf(h.container)[0]!)).toBe(false)
    expect(isChecked(rowsOf(h.container)[1]!)).toBe(false)
    await h.setProps({ data: page2 })
    expect(isChecked(rowsOf(h.container)[0]!)).toBe(true)
    expect(isChecked(rowsOf(h.container)[1]!)).toBe(true)
    h.unmount()
  })

  it('跨页数据刷新：同主键新对象静默更新引用，事件返回最新对象', async () => {
    const page1 = data.slice(0, 2)
    const h = mountVapor(FitTable, {
      props: { data: page1, columns: selectionColumns, rowKey: 'id' },
    })
    click(rowsOf(h.container)[0]!.querySelector('.fit-checkbox'))
    await h.rerender()
    const refreshed = page1.map((row) => ({ ...row, name: `${String(row.name)}*` }))
    await h.setProps({ data: refreshed })
    expect(h.emitted()['selection-change']).toHaveLength(1)
    expect(isChecked(rowsOf(h.container)[0]!)).toBe(true)
    click(rowsOf(h.container)[1]!.querySelector('.fit-checkbox'))
    await h.rerender()
    const changes = h.emitted()['selection-change']!
    expect(changes).toHaveLength(2)
    expect(changes[1]?.[0]).toEqual([refreshed[0]!, refreshed[1]!])
    expect((changes[1]![0] as FitTableRow[])[0]).toBe(refreshed[0]!)
    h.unmount()
  })

  it('跨页返回：其他页选中记录在新对象数据中静默更新引用', async () => {
    const page1 = data.slice(0, 2)
    const page2 = [data[2]!]
    const h = mountVapor(FitTable, {
      props: { data: page1, columns: selectionColumns, rowKey: 'id' },
    })
    click(rowsOf(h.container)[0]!.querySelector('.fit-checkbox'))
    await h.rerender()
    await h.setProps({ data: page2 })
    const page1Refreshed = page1.map((row) => ({ ...row, name: `${String(row.name)}*` }))
    await h.setProps({ data: page1Refreshed })
    expect(h.emitted()['selection-change']).toHaveLength(1)
    expect(isChecked(rowsOf(h.container)[0]!)).toBe(true)
    click(rowsOf(h.container)[1]!.querySelector('.fit-checkbox'))
    await h.rerender()
    const changes = h.emitted()['selection-change']!
    expect(changes).toHaveLength(2)
    expect((changes[1]![0] as FitTableRow[])[0]).toBe(page1Refreshed[0]!)
    h.unmount()
  })

  it('排序后选择：选中态随行移动保持，排序不改变选中集合', async () => {
    const sortColumns: FitTableColumn[] = [
      { key: 'sel', type: 'selection' },
      { key: 'name', label: '姓名' },
      { key: 'age', label: '年龄', sortable: true },
    ]
    const h = mountVapor(FitTable, { props: { data, columns: sortColumns, rowKey: 'id' } })
    click(rowsOf(h.container)[0]!.querySelector('.fit-checkbox'))
    await h.rerender()
    click(h.container.querySelector('.fit-table__sort-trigger'))
    await h.rerender()
    expect(rowsOf(h.container)[0]!.textContent).toContain('张三')
    expect(isChecked(rowsOf(h.container)[0]!)).toBe(true)
    expect(h.emitted()['selection-change']).toHaveLength(1)
    click(rowsOf(h.container)[2]!.querySelector('.fit-checkbox'))
    await h.rerender()
    expect(h.emitted()['selection-change']?.[1]).toEqual([[data[0]!, data[1]!]])
    h.unmount()
  })

  it('单选模式：新选择替换旧选择，重复选中/取消不重复发事件', async () => {
    const singleColumns: FitTableColumn[] = [
      { key: 'sel', type: 'selection', multiple: false },
      ...columns,
    ]
    const h = mountVapor(StateHost, { props: { data, columns: singleColumns, rowKey: 'id' } })
    click(h.container.querySelector('.toggle-first-true'))
    await h.rerender()
    expect(h.emitted()['selection-change']).toEqual([[[data[0]!]]])
    click(h.container.querySelector('.toggle-first-true'))
    await h.rerender()
    expect(h.emitted()['selection-change']).toHaveLength(1)
    click(h.container.querySelector('.toggle-second-true'))
    await h.rerender()
    expect(h.emitted()['selection-change']?.[1]).toEqual([[data[1]!]])
    expect(isChecked(rowsOf(h.container)[0]!)).toBe(false)
    expect(isChecked(rowsOf(h.container)[1]!)).toBe(true)
    click(h.container.querySelector('.toggle-first-false'))
    await h.rerender()
    expect(h.emitted()['selection-change']).toHaveLength(2)
    click(h.container.querySelector('.toggle-second-false'))
    await h.rerender()
    expect(h.emitted()['selection-change']?.[2]).toEqual([[]])
    expect(isChecked(rowsOf(h.container)[1]!)).toBe(false)
    h.unmount()
  })

  it('禁用行：用户与命令式选择均不可新增；全选跳过禁用行；已选禁用行可命令式取消', async () => {
    const disabledColumns: FitTableColumn[] = [
      { key: 'sel', type: 'selection', selectable: (row) => row.id !== 2 },
      ...columns,
    ]
    const h = mountVapor(StateHost, { props: { data, columns: disabledColumns, rowKey: 'id' } })
    click(rowsOf(h.container)[1]!.querySelector('.fit-checkbox'))
    await h.rerender()
    expect(h.emitted()['selection-change']).toBeUndefined()
    click(h.container.querySelector('.toggle-second-true'))
    await h.rerender()
    expect(h.emitted()['selection-change']).toBeUndefined()
    expect(h.emitted().select).toBeUndefined()
    click(h.container.querySelector('.toggle-all'))
    await h.rerender()
    expect(h.emitted()['select-all']?.at(-1)).toEqual([[data[0]!, data[2]!]])
    h.unmount()

    const dynamicColumns: FitTableColumn[] = [
      { key: 'sel', type: 'selection', selectable: (row) => !String(row.name).endsWith('*') },
      ...columns,
    ]
    const d = mountVapor(StateHost, { props: { data, columns: dynamicColumns, rowKey: 'id' } })
    click(d.container.querySelector('.toggle-first-true'))
    await d.rerender()
    expect(d.emitted()['selection-change']).toHaveLength(1)
    click(d.container.querySelector('.refresh-same-keys'))
    await d.rerender()
    expect(isChecked(rowsOf(d.container)[0]!)).toBe(true)
    expect(
      rowsOf(d.container)[0]!.querySelector<HTMLInputElement>('.fit-checkbox input')?.disabled,
    ).toBe(true)
    click(d.container.querySelector('.toggle-first-false'))
    await d.rerender()
    expect(d.emitted()['selection-change']?.[1]).toEqual([[]])
    click(d.container.querySelector('.toggle-first-true'))
    await d.rerender()
    expect(d.emitted()['selection-change']).toHaveLength(2)
    expect(isChecked(rowsOf(d.container)[0]!)).toBe(false)
    d.unmount()
  })

  it('clearSelection 清空全部选择（含其他页），空集合时不重复发事件', async () => {
    const page1 = data.slice(0, 2)
    const page2 = [data[2]!, { id: 4, name: '赵六', age: 22, address: '成都市' }]
    const h = mountVapor(StateHost, {
      props: { data: page1, columns: selectionColumns, rowKey: 'id' },
    })
    click(h.container.querySelector('.toggle-first-true'))
    await h.rerender()
    await h.setProps({ data: page2 })
    click(h.container.querySelector('.toggle-all'))
    await h.rerender()
    expect(h.emitted()['select-all']?.at(-1)).toEqual([[page1[0]!, page2[0]!, page2[1]!]])
    click(h.container.querySelector('.clear-selection'))
    await h.rerender()
    expect(h.emitted()['selection-change']?.at(-1)).toEqual([[]])
    const count = h.emitted()['selection-change']!.length
    click(h.container.querySelector('.clear-selection'))
    await h.rerender()
    expect(h.emitted()['selection-change']).toHaveLength(count)
    await h.setProps({ data: page1 })
    expect(isChecked(rowsOf(h.container)[0]!)).toBe(false)
    h.unmount()
  })

  it('数据清空与重新加载：选中集合保留，同主键重新加载静默更新引用', async () => {
    const h = mountVapor(StateHost, { props: { data, columns: selectionColumns, rowKey: 'id' } })
    click(h.container.querySelector('.toggle-first-true'))
    await h.rerender()
    expect(h.emitted()['selection-change']).toHaveLength(1)
    click(h.container.querySelector('.clear-rows'))
    await h.rerender()
    expect(rowsOf(h.container)).toHaveLength(0)
    expect(h.emitted()['selection-change']).toHaveLength(1)
    click(h.container.querySelector('.reload-rows'))
    await h.rerender()
    const reloaded = h.emitted()['rows-change']?.at(-1)?.[0] as FitTableRow[]
    expect(rowsOf(h.container)).toHaveLength(3)
    expect(isChecked(rowsOf(h.container)[0]!)).toBe(true)
    expect(h.emitted()['selection-change']).toHaveLength(1)
    click(h.container.querySelector('.toggle-second-true'))
    await h.rerender()
    const changes = h.emitted()['selection-change']!
    expect(changes).toHaveLength(2)
    expect(changes[1]?.[0]).toEqual([reloaded[0]!, reloaded[1]!])
    expect((changes[1]![0] as FitTableRow[])[0]).toBe(reloaded[0]!)
    h.unmount()
  })

  it('无变化不重复发事件：无可选行时全选不触发事件', async () => {
    const noneColumns: FitTableColumn[] = [
      { key: 'sel', type: 'selection', selectable: () => false },
      ...columns,
    ]
    const h = mountVapor(StateHost, { props: { data, columns: noneColumns, rowKey: 'id' } })
    click(h.container.querySelector('.toggle-all'))
    await h.rerender()
    expect(h.emitted()['select-all']).toBeUndefined()
    expect(h.emitted()['selection-change']).toBeUndefined()
    h.unmount()
  })
})

describe('FitTable 数据响应式与排序契约（4.3 / 4.4）', () => {
  it('shallowRef 数据契约：map 替换更新行内容并保持当前行/选中；展开追加新行', async () => {
    const h = mountVapor(StateHost, {
      props: { data, columns: selectionColumns, rowKey: 'id', highlightCurrentRow: true },
    })
    click(rowsOf(h.container)[0]!)
    click(rowsOf(h.container)[0]!.querySelector('.fit-checkbox'))
    await h.rerender()
    expect(isCurrent(rowsOf(h.container)[0]!)).toBe(true)
    expect(isChecked(rowsOf(h.container)[0]!)).toBe(true)
    click(h.container.querySelector('.refresh-same-keys'))
    await h.rerender()
    expect(rowsOf(h.container)[0]!.textContent).toContain('张三*')
    expect(isCurrent(rowsOf(h.container)[0]!)).toBe(true)
    expect(isChecked(rowsOf(h.container)[0]!)).toBe(true)
    click(h.container.querySelector('.append-row'))
    await h.rerender()
    expect(rowsOf(h.container)).toHaveLength(4)
    expect(rowsOf(h.container)[3]!.textContent).toContain('赵六')
    h.unmount()
  })

  it('缺省 data/columns：空表渲染、空态 colspan 0、无行无表头单元格', () => {
    const h = mountVapor(FitTable, { props: {} })
    expect(rowsOf(h.container)).toHaveLength(0)
    expect(h.container.querySelectorAll('.fit-table__header-cell')).toHaveLength(0)
    const empty = h.container.querySelector('.fit-table__empty')
    expect(empty).not.toBeNull()
    expect(empty?.getAttribute('colspan')).toBe('0')
    h.unmount()
  })

  it('单元格空值（null/undefined）渲染为空串；sortable 无 label 时 aria-label 回退 key', async () => {
    const cols: FitTableColumn[] = [
      { key: 'name', label: '姓名' },
      { key: 'age', sortable: true },
    ]
    const rows: FitTableRow[] = [
      { id: 1, name: null, age: 20 },
      { id: 2, name: undefined, age: 10 },
    ]
    const h = mountVapor(FitTable, { props: { data: rows, columns: cols, rowKey: 'id' } })
    const first = cellsOf(rowsOf(h.container)[0]!)
    expect(first[0]!.textContent).toBe('')
    expect(cellsOf(rowsOf(h.container)[1]!)[0]!.textContent).toBe('')
    const trigger = h.container.querySelector('.fit-table__sort-trigger')
    expect(trigger?.getAttribute('aria-label')).toBe('按age排序')
    click(trigger)
    await h.rerender()
    expect(rowsOf(h.container).map((r) => cellsOf(r)[1]!.textContent)).toEqual(['10', '20'])
    h.unmount()
  })

  it('字符串排序相等值比较返回 0（稳定排序不抛错）', async () => {
    const cols: FitTableColumn[] = [{ key: 'v', label: 'V', sortable: true }]
    const rows: FitTableRow[] = [
      { id: 1, v: 'same' },
      { id: 2, v: 'same' },
      { id: 3, v: 'alpha' },
    ]
    const h = mountVapor(FitTable, { props: { data: rows, columns: cols, rowKey: 'id' } })
    click(h.container.querySelector('.fit-table__sort-trigger'))
    await h.rerender()
    expect(rowsOf(h.container).map((r) => cellsOf(r)[0]!.textContent)).toEqual([
      'alpha',
      'same',
      'same',
    ])
    click(h.container.querySelector('.fit-table__sort-trigger'))
    await h.rerender()
    expect(rowsOf(h.container).map((r) => cellsOf(r)[0]!.textContent)).toEqual([
      'same',
      'same',
      'alpha',
    ])
    h.unmount()
  })

  it('同主键刷新多行选中：全部选中引用静默更新，不重复发事件', async () => {
    const h = mountVapor(StateHost, { props: { data, columns: selectionColumns, rowKey: 'id' } })
    click(h.container.querySelector('.toggle-first-true'))
    click(h.container.querySelector('.toggle-second-true'))
    await h.rerender()
    expect(h.emitted()['selection-change']).toHaveLength(2)
    click(h.container.querySelector('.refresh-same-keys'))
    await h.rerender()
    const latest = h.emitted()['rows-change']?.[0]?.[0] as FitTableRow[]
    expect(h.emitted()['selection-change']).toHaveLength(2)
    expect(isChecked(rowsOf(h.container)[0]!)).toBe(true)
    expect(isChecked(rowsOf(h.container)[1]!)).toBe(true)
    click(h.container.querySelector('.toggle-first-true'))
    await h.rerender()
    expect(h.emitted()['selection-change']).toHaveLength(2)
    click(h.container.querySelector('.toggle-second-false'))
    await h.rerender()
    const changes = h.emitted()['selection-change']!
    expect(changes).toHaveLength(3)
    expect(changes[2]?.[0]).toEqual([latest[0]!])
    expect((changes[2]![0] as FitTableRow[])[0]).toBe(latest[0]!)
    expect(isChecked(rowsOf(h.container)[1]!)).toBe(false)
    h.unmount()
  })

  it('同大小不同主键的选择集合：正常广播 selection-change', async () => {
    const h = mountVapor(StateHost, { props: { data, columns: selectionColumns, rowKey: 'id' } })
    click(h.container.querySelector('.toggle-first-true'))
    await h.rerender()
    expect(h.emitted()['selection-change']).toEqual([[[data[0]!]]])
    await h.setProps({ data: [data[1]!] })
    click(rowsOf(h.container)[0]!.querySelector('.fit-checkbox'))
    await h.rerender()
    expect(h.emitted()['selection-change']).toHaveLength(2)
    expect(h.emitted()['selection-change']?.[1]).toEqual([[data[0]!, data[1]!]])
    h.unmount()
  })

  it('toggleRowSelection 传入不在当前数据的行：忽略且不发出事件', async () => {
    const h = mountVapor(TableExtraHost, {
      props: { data, columns: selectionColumns, rowKey: 'id' },
    })
    click(h.container.querySelector('.toggle-unknown'))
    await h.rerender()
    expect(h.emitted()['selection-change']).toBeUndefined()
    expect(h.emitted().select).toBeUndefined()
    expect(isChecked(rowsOf(h.container)[0]!)).toBe(false)
    h.unmount()
  })

  it('跨页操作：全选合并、取消全选保留他页、清空跨页、排序后选中保持', async () => {
    const page1 = data.slice(0, 2)
    const page2 = [data[2]!, { id: 4, name: '赵六', age: 22, address: '成都市' }]
    const sortColumns: FitTableColumn[] = [
      { key: 'sel', type: 'selection' },
      { key: 'name', label: '姓名' },
      { key: 'age', label: '年龄', sortable: true },
    ]
    const h = mountVapor(TableExtraHost, {
      props: { data: page1, columns: sortColumns, rowKey: 'id' },
    })
    click(rowsOf(h.container)[0]!.querySelector('.fit-checkbox'))
    await h.rerender()
    await h.setProps({ data: page2 })
    click(h.container.querySelector('.toggle-all'))
    await h.rerender()
    expect(h.emitted()['select-all']?.at(-1)).toEqual([[page1[0]!, page2[0]!, page2[1]!]])
    // 排序后选中态跟随主键移动
    click(h.container.querySelector('.fit-table__sort-trigger'))
    await h.rerender()
    expect(rowsOf(h.container)[0]!.textContent).toContain('赵六')
    expect(isChecked(rowsOf(h.container)[0]!)).toBe(true)
    expect(isChecked(rowsOf(h.container)[1]!)).toBe(true)
    // 再次全选（当前页已全选）→ 取消当前页全选，保留其他页
    click(h.container.querySelector('.toggle-all'))
    await h.rerender()
    expect(h.emitted()['select-all']?.at(-1)).toEqual([[page1[0]!]])
    expect(isChecked(rowsOf(h.container)[0]!)).toBe(false)
    expect(isChecked(rowsOf(h.container)[1]!)).toBe(false)
    // 返回第 1 页：第 1 页选中保留
    await h.setProps({ data: page1 })
    expect(isChecked(rowsOf(h.container)[0]!)).toBe(true)
    expect(isChecked(rowsOf(h.container)[1]!)).toBe(false)
    // 跨页清空
    click(h.container.querySelector('.clear-selection'))
    await h.rerender()
    expect(h.emitted()['selection-change']?.at(-1)).toEqual([[]])
    await h.setProps({ data: page2 })
    expect(isChecked(rowsOf(h.container)[0]!)).toBe(false)
    expect(isChecked(rowsOf(h.container)[1]!)).toBe(false)
    h.unmount()
  })

  it('setCurrentRow 未知主键：数据加载后恢复高亮；命令式排序与清除排序', async () => {
    const h = mountVapor(TableExtraHost, {
      props: { data: [], columns, rowKey: 'id', highlightCurrentRow: true },
    })
    click(h.container.querySelector('.set-current-unknown'))
    await h.rerender()
    expect(h.container.querySelector('.is-current')).toBeNull()
    await h.setProps({ data })
    expect(h.container.querySelector('.is-current')).toBeNull()
    click(h.container.querySelector('.set-current-first'))
    await h.rerender()
    expect(isCurrent(rowsOf(h.container)[0]!)).toBe(true)
    click(h.container.querySelector('.sort-desc'))
    await h.rerender()
    expect(rowsOf(h.container).map((r) => cellsOf(r)[1]!.textContent)).toEqual(['30', '28', '25'])
    expect(isCurrent(rowsOf(h.container)[2]!)).toBe(true)
    click(h.container.querySelector('.sort-asc'))
    await h.rerender()
    expect(rowsOf(h.container).map((r) => cellsOf(r)[1]!.textContent)).toEqual(['25', '28', '30'])
    click(h.container.querySelector('.clear-sort'))
    await h.rerender()
    expect(rowsOf(h.container).map((r) => cellsOf(r)[1]!.textContent)).toEqual(['25', '30', '28'])
    h.unmount()
  })

  it('defaultSort 置空清除排序；spanMethod 返回 undefined 默认 1×1', async () => {
    const h = mountVapor(FitTable, {
      props: {
        data,
        columns,
        defaultSort: { prop: 'age', order: 'ascending' },
        spanMethod: () => undefined,
      },
    })
    expect(rowsOf(h.container).map((r) => cellsOf(r)[1]!.textContent)).toEqual(['25', '28', '30'])
    expect(cellsOf(rowsOf(h.container)[0]!)[0]!.getAttribute('rowspan')).toBe('1')
    expect(cellsOf(rowsOf(h.container)[0]!)[0]!.getAttribute('colspan')).toBe('1')
    await h.setProps({ defaultSort: undefined })
    expect(rowsOf(h.container).map((r) => cellsOf(r)[1]!.textContent)).toEqual(['25', '30', '28'])
    h.unmount()
  })

  it('排序循环与事件契约保持：asc → desc → 取消，取消静默，当前行与选中不受排序影响', async () => {
    const sortColumns: FitTableColumn[] = [
      { key: 'sel', type: 'selection' },
      { key: 'name', label: '姓名' },
      { key: 'age', label: '年龄', sortable: true },
    ]
    const h = mountVapor(FitTable, {
      props: { data, columns: sortColumns, rowKey: 'id', highlightCurrentRow: true },
    })
    click(rowsOf(h.container)[0]!)
    click(rowsOf(h.container)[0]!.querySelector('.fit-checkbox'))
    await h.rerender()
    const th = h.container.querySelectorAll('.fit-table__header-cell')[2]!
    click(th)
    await h.rerender()
    expect(h.emitted().sort).toEqual([['age', 'ascending']])
    expect(rowsOf(h.container).map((r) => cellsOf(r)[2]!.textContent)).toEqual(['25', '28', '30'])
    expect(isCurrent(rowsOf(h.container)[0]!)).toBe(true)
    expect(isChecked(rowsOf(h.container)[0]!)).toBe(true)
    click(th)
    await h.rerender()
    expect(h.emitted().sort).toEqual([
      ['age', 'ascending'],
      ['age', 'descending'],
    ])
    expect(rowsOf(h.container).map((r) => cellsOf(r)[2]!.textContent)).toEqual(['30', '28', '25'])
    expect(isCurrent(rowsOf(h.container)[2]!)).toBe(true)
    expect(isChecked(rowsOf(h.container)[2]!)).toBe(true)
    click(th)
    await h.rerender()
    expect(h.emitted().sort).toHaveLength(2)
    expect(rowsOf(h.container).map((r) => cellsOf(r)[2]!.textContent)).toEqual(['25', '30', '28'])
    expect(isCurrent(rowsOf(h.container)[0]!)).toBe(true)
    expect(isChecked(rowsOf(h.container)[0]!)).toBe(true)
    h.unmount()
  })
})
