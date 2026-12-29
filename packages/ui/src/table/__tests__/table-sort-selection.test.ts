import { describe, expect, it } from 'vitest'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import FitTable from '../table.vue'
import ControlledSelectionHost from './controlled-selection-host.vue'
import SortHost from './sort-host.vue'
import type { FitTableColumn, FitTableRow } from '../types'

const columns: FitTableColumn[] = [
  { key: 'name', label: '姓名', width: 120 },
  { key: 'age', label: '年龄', width: 80, sortable: true },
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
function isChecked(row: HTMLElement): boolean {
  return row.querySelector('.fit-checkbox.is-checked') !== null
}
function headerBox(container: HTMLElement): HTMLElement {
  return container.querySelector('thead .fit-checkbox') as HTMLElement
}

describe('FitTable 远程排序与 sort-change', () => {
  it('remoteSort：点击表头仅通知业务，不对当前页数据本地重排；asc → desc → 取消循环', async () => {
    const h = mountVapor(FitTable, {
      props: { data, columns, rowKey: 'id', remoteSort: true },
    })
    const th = h.container.querySelectorAll<HTMLElement>('.fit-table__header-cell')[1]!
    const ages = () => rowsOf(h.container).map((row) => cellsOf(row)[1]!.textContent)
    expect(ages()).toEqual(['25', '30', '28'])

    click(th)
    await h.rerender()
    expect(th.getAttribute('aria-sort')).toBe('ascending')
    expect(h.emitted().sort).toEqual([['age', 'ascending']])
    expect(h.emitted()['sort-change']).toEqual([[{ prop: 'age', order: 'ascending' }]])
    expect(ages()).toEqual(['25', '30', '28'])

    click(th)
    await h.rerender()
    expect(th.getAttribute('aria-sort')).toBe('descending')
    expect(h.emitted().sort).toEqual([
      ['age', 'ascending'],
      ['age', 'descending'],
    ])
    expect(h.emitted()['sort-change']).toEqual([
      [{ prop: 'age', order: 'ascending' }],
      [{ prop: 'age', order: 'descending' }],
    ])
    expect(ages()).toEqual(['25', '30', '28'])

    click(th)
    await h.rerender()
    expect(th.getAttribute('aria-sort')).toBe('none')
    expect(h.emitted().sort).toHaveLength(2)
    expect(h.emitted()['sort-change']).toEqual([
      [{ prop: 'age', order: 'ascending' }],
      [{ prop: 'age', order: 'descending' }],
      [null],
    ])
    expect(ages()).toEqual(['25', '30', '28'])
    h.unmount()
  })

  it('本地排序：sort-change 与 sort 同步发出，取消排序 sort-change 传 null 且 sort 不发出', async () => {
    const h = mountVapor(FitTable, { props: { data, columns, rowKey: 'id' } })
    const th = h.container.querySelectorAll<HTMLElement>('.fit-table__header-cell')[1]!
    const ages = () => rowsOf(h.container).map((row) => cellsOf(row)[1]!.textContent)

    click(th)
    await h.rerender()
    expect(ages()).toEqual(['25', '28', '30'])
    expect(h.emitted().sort).toEqual([['age', 'ascending']])
    expect(h.emitted()['sort-change']).toEqual([[{ prop: 'age', order: 'ascending' }]])

    click(th)
    await h.rerender()
    expect(ages()).toEqual(['30', '28', '25'])
    expect(h.emitted().sort).toEqual([
      ['age', 'ascending'],
      ['age', 'descending'],
    ])
    expect(h.emitted()['sort-change']).toEqual([
      [{ prop: 'age', order: 'ascending' }],
      [{ prop: 'age', order: 'descending' }],
    ])

    click(th)
    await h.rerender()
    expect(ages()).toEqual(['25', '30', '28'])
    expect(h.emitted().sort).toHaveLength(2)
    expect(h.emitted()['sort-change']).toEqual([
      [{ prop: 'age', order: 'ascending' }],
      [{ prop: 'age', order: 'descending' }],
      [null],
    ])
    h.unmount()
  })

  it('sort()/clearSort() 触发排序状态变化时发出 sort-change（不重复 emit sort，幂等不重复发）', async () => {
    const h = mountVapor(SortHost, { props: { data, columns } })
    click(h.container.querySelector('.sort-asc'))
    await h.rerender()
    expect(h.emitted()['sort-change']).toEqual([[{ prop: 'age', order: 'ascending' }]])
    expect(h.emitted().sort).toBeUndefined()
    expect(rowsOf(h.container).map((r) => cellsOf(r)[1]!.textContent)).toEqual(['25', '28', '30'])

    click(h.container.querySelector('.sort-asc'))
    await h.rerender()
    expect(h.emitted()['sort-change']).toHaveLength(1)

    click(h.container.querySelector('.sort-desc'))
    await h.rerender()
    expect(h.emitted()['sort-change']).toEqual([
      [{ prop: 'age', order: 'ascending' }],
      [{ prop: 'age', order: 'descending' }],
    ])
    expect(rowsOf(h.container).map((r) => cellsOf(r)[1]!.textContent)).toEqual(['30', '28', '25'])

    click(h.container.querySelector('.clear-sort'))
    await h.rerender()
    expect(h.emitted()['sort-change']).toEqual([
      [{ prop: 'age', order: 'ascending' }],
      [{ prop: 'age', order: 'descending' }],
      [null],
    ])
    expect(rowsOf(h.container).map((r) => cellsOf(r)[1]!.textContent)).toEqual(['25', '30', '28'])

    click(h.container.querySelector('.clear-sort'))
    await h.rerender()
    expect(h.emitted()['sort-change']).toHaveLength(3)
    expect(h.emitted().sort).toBeUndefined()
    h.unmount()
  })

  it('remoteSort 下 sort()/clearSort() 同样发出 sort-change 且不本地重排', async () => {
    const h = mountVapor(SortHost, { props: { data, columns, remoteSort: true } })
    click(h.container.querySelector('.sort-asc'))
    await h.rerender()
    expect(h.emitted()['sort-change']).toEqual([[{ prop: 'age', order: 'ascending' }]])
    expect(rowsOf(h.container).map((r) => cellsOf(r)[1]!.textContent)).toEqual(['25', '30', '28'])
    click(h.container.querySelector('.clear-sort'))
    await h.rerender()
    expect(h.emitted()['sort-change']).toEqual([[{ prop: 'age', order: 'ascending' }], [null]])
    expect(rowsOf(h.container).map((r) => cellsOf(r)[1]!.textContent)).toEqual(['25', '30', '28'])
    h.unmount()
  })

  it('defaultSort：初始挂载不触发 sort-change，后续变化触发；remoteSort 下不本地重排', async () => {
    const h = mountVapor(FitTable, {
      props: {
        data,
        columns,
        rowKey: 'id',
        remoteSort: true,
        defaultSort: { prop: 'age', order: 'descending' },
      },
    })
    expect(h.emitted()['sort-change']).toBeUndefined()
    expect(rowsOf(h.container).map((r) => cellsOf(r)[1]!.textContent)).toEqual(['25', '30', '28'])
    const th = h.container.querySelectorAll<HTMLElement>('.fit-table__header-cell')[1]!
    expect(th.getAttribute('aria-sort')).toBe('descending')

    await h.setProps({ defaultSort: { prop: 'age', order: 'ascending' } })
    expect(h.emitted()['sort-change']).toEqual([[{ prop: 'age', order: 'ascending' }]])
    expect(rowsOf(h.container).map((r) => cellsOf(r)[1]!.textContent)).toEqual(['25', '30', '28'])

    await h.setProps({ defaultSort: undefined })
    expect(h.emitted()['sort-change']).toEqual([[{ prop: 'age', order: 'ascending' }], [null]])
    expect(th.getAttribute('aria-sort')).toBe('none')
    h.unmount()
  })
})

describe('FitTable 受控选择（selectedRowKeys）', () => {
  it('受控模式：点击发出 update:selectedRowKeys 与 selection-change/select，显示以 prop 为准', async () => {
    const h = mountVapor(FitTable, {
      props: { data, columns: selectionColumns, rowKey: 'id', selectedRowKeys: [1] },
    })
    expect(isChecked(rowsOf(h.container)[0]!)).toBe(true)
    expect(isChecked(rowsOf(h.container)[1]!)).toBe(false)

    click(rowsOf(h.container)[1]!.querySelector('.fit-checkbox'))
    await h.rerender()
    expect(h.emitted()['update:selectedRowKeys']).toEqual([[[1, 2]]])
    expect(h.emitted()['selection-change']).toEqual([[[data[0]!, data[1]!]]])
    expect(h.emitted().select).toEqual([[[data[0]!, data[1]!], data[1]!]])
    // 受控：父级未回流 prop 前显示不变
    expect(isChecked(rowsOf(h.container)[0]!)).toBe(true)
    expect(isChecked(rowsOf(h.container)[1]!)).toBe(false)

    await h.setProps({ selectedRowKeys: [1, 2] })
    expect(isChecked(rowsOf(h.container)[0]!)).toBe(true)
    expect(isChecked(rowsOf(h.container)[1]!)).toBe(true)
    // 外部 prop 更新不重复发 selection-change
    expect(h.emitted()['selection-change']).toHaveLength(1)
    h.unmount()
  })

  it('受控模式：外部更新 selectedRowKeys 驱动勾选态与表头半选/全选', async () => {
    const h = mountVapor(FitTable, {
      props: { data, columns: selectionColumns, rowKey: 'id', selectedRowKeys: [] },
    })
    expect(headerBox(h.container).classList.contains('is-checked')).toBe(false)
    await h.setProps({ selectedRowKeys: [2] })
    expect(isChecked(rowsOf(h.container)[1]!)).toBe(true)
    expect(headerBox(h.container).classList.contains('is-indeterminate')).toBe(true)
    await h.setProps({ selectedRowKeys: [1, 2, 3] })
    expect(headerBox(h.container).classList.contains('is-checked')).toBe(true)
    expect(headerBox(h.container).classList.contains('is-indeterminate')).toBe(false)
    await h.setProps({ selectedRowKeys: [] })
    expect(rowsOf(h.container).every((row) => !isChecked(row))).toBe(true)
    expect(h.emitted()['selection-change']).toBeUndefined()
    h.unmount()
  })

  it('受控跨页勾选：不在当前页的键保持，数据回到当前页恢复勾选，全选合并/取消仅影响当前页', async () => {
    const page1 = data.slice(0, 2)
    const page2 = [data[2]!, { id: 4, name: '赵六', age: 22, address: '成都市' }]
    const h = mountVapor(ControlledSelectionHost, {
      props: {
        data: page1,
        columns: selectionColumns,
        initialKeys: [1],
        'onUpdate:selectedRowKeys': () => {},
      },
    })
    expect(isChecked(rowsOf(h.container)[0]!)).toBe(true)
    expect(isChecked(rowsOf(h.container)[1]!)).toBe(false)

    await h.setProps({ data: page2 })
    expect(h.container.querySelector('.keys-state')?.textContent).toBe('1')
    expect(isChecked(rowsOf(h.container)[0]!)).toBe(false)
    expect(isChecked(rowsOf(h.container)[1]!)).toBe(false)
    expect(headerBox(h.container).classList.contains('is-checked')).toBe(false)

    click(headerBox(h.container))
    await h.rerender()
    expect(h.container.querySelector('.keys-state')?.textContent).toBe('1,3,4')
    expect(h.emitted()['select-all']?.at(-1)).toEqual([[page1[0]!, page2[0]!, page2[1]!]])
    expect(isChecked(rowsOf(h.container)[0]!)).toBe(true)
    expect(isChecked(rowsOf(h.container)[1]!)).toBe(true)

    await h.setProps({ data: page1 })
    expect(isChecked(rowsOf(h.container)[0]!)).toBe(true)
    expect(isChecked(rowsOf(h.container)[1]!)).toBe(false)
    expect(headerBox(h.container).classList.contains('is-indeterminate')).toBe(true)

    click(headerBox(h.container))
    await h.rerender()
    expect(h.container.querySelector('.keys-state')?.textContent).toBe('1,3,4,2')
    expect(h.emitted()['select-all']?.at(-1)).toEqual([
      [page1[0]!, page2[0]!, page2[1]!, page1[1]!],
    ])
    expect(isChecked(rowsOf(h.container)[0]!)).toBe(true)
    expect(isChecked(rowsOf(h.container)[1]!)).toBe(true)

    click(headerBox(h.container))
    await h.rerender()
    expect(h.container.querySelector('.keys-state')?.textContent).toBe('3,4')
    expect(h.emitted()['select-all']?.at(-1)).toEqual([[page2[0]!, page2[1]!]])
    expect(isChecked(rowsOf(h.container)[0]!)).toBe(false)
    expect(isChecked(rowsOf(h.container)[1]!)).toBe(false)

    await h.setProps({ data: page2 })
    expect(isChecked(rowsOf(h.container)[0]!)).toBe(true)
    expect(isChecked(rowsOf(h.container)[1]!)).toBe(true)
    h.unmount()
  })

  it('受控单选（multiple=false）：新选择替换旧选择', async () => {
    const singleColumns: FitTableColumn[] = [
      { key: 'sel', type: 'selection', multiple: false },
      ...columns,
    ]
    const h = mountVapor(ControlledSelectionHost, {
      props: {
        data,
        columns: singleColumns,
        initialKeys: [1],
        'onUpdate:selectedRowKeys': () => {},
      },
    })
    expect(h.container.querySelector('thead .fit-checkbox')).toBeNull()
    expect(isChecked(rowsOf(h.container)[0]!)).toBe(true)
    click(rowsOf(h.container)[2]!.querySelector('.fit-checkbox'))
    await h.rerender()
    expect(h.container.querySelector('.keys-state')?.textContent).toBe('3')
    expect(h.emitted()['selection-change']?.at(-1)).toEqual([[data[2]!]])
    expect(h.emitted().select?.at(-1)).toEqual([[data[2]!], data[2]!])
    expect(isChecked(rowsOf(h.container)[0]!)).toBe(false)
    expect(isChecked(rowsOf(h.container)[2]!)).toBe(true)
    h.unmount()
  })

  it('受控模式 selectable：禁用行不可新增、不参与全选；命令式取消已选禁用行可用', async () => {
    const disabledColumns: FitTableColumn[] = [
      { key: 'sel', type: 'selection', selectable: (row) => row.id !== 2 },
      ...columns,
    ]
    const h = mountVapor(ControlledSelectionHost, {
      props: {
        data,
        columns: disabledColumns,
        initialKeys: [2],
        'onUpdate:selectedRowKeys': () => {},
      },
    })
    expect(isChecked(rowsOf(h.container)[1]!)).toBe(true)
    click(rowsOf(h.container)[1]!.querySelector('.fit-checkbox'))
    await h.rerender()
    expect(h.emitted()['selection-change']).toBeUndefined()
    expect(h.emitted()['update:selectedRowKeys']).toBeUndefined()

    click(rowsOf(h.container)[0]!.querySelector('.fit-checkbox'))
    await h.rerender()
    expect(h.container.querySelector('.keys-state')?.textContent).toBe('2,1')

    click(h.container.querySelector('.toggle-all'))
    await h.rerender()
    // 当前页可选行未全选 → 合并当前页可选行（保留已选禁用行 2）
    expect(h.container.querySelector('.keys-state')?.textContent).toBe('2,1,3')
    expect(h.emitted()['select-all']?.at(-1)).toEqual([[data[1]!, data[0]!, data[2]!]])

    click(h.container.querySelector('.toggle-all'))
    await h.rerender()
    // 当前页可选行已全选 → 取消当前页全部键（含已选禁用行 2）
    expect(h.container.querySelector('.keys-state')?.textContent).toBe('')
    expect(h.emitted()['select-all']?.at(-1)).toEqual([[]])

    click(h.container.querySelector('.toggle-all'))
    await h.rerender()
    expect(h.container.querySelector('.keys-state')?.textContent).toBe('1,3')
    expect(h.emitted()['select-all']?.at(-1)).toEqual([[data[0]!, data[2]!]])
    h.unmount()
  })

  it('受控模式命令式入口：toggleRowSelection / clearSelection / toggleAllSelection 与未知行忽略', async () => {
    const h = mountVapor(ControlledSelectionHost, {
      props: {
        data,
        columns: selectionColumns,
        initialKeys: [1, 2],
        'onUpdate:selectedRowKeys': () => {},
      },
    })
    click(h.container.querySelector('.toggle-first-false'))
    await h.rerender()
    expect(h.container.querySelector('.keys-state')?.textContent).toBe('2')
    expect(h.emitted()['update:selectedRowKeys']?.at(-1)).toEqual([[2]])
    expect(h.emitted()['selection-change']?.at(-1)).toEqual([[data[1]!]])
    expect(h.emitted().select?.at(-1)).toEqual([[data[1]!], data[0]!])

    click(h.container.querySelector('.toggle-first-false'))
    await h.rerender()
    expect(h.emitted()['selection-change']).toHaveLength(1)

    click(h.container.querySelector('.toggle-unknown'))
    await h.rerender()
    expect(h.emitted()['selection-change']).toHaveLength(1)

    click(h.container.querySelector('.toggle-second-true'))
    await h.rerender()
    expect(h.emitted()['selection-change']).toHaveLength(1)

    click(h.container.querySelector('.toggle-second-true'))
    await h.rerender()
    expect(h.container.querySelector('.keys-state')?.textContent).toBe('2')

    click(h.container.querySelector('.clear-selection'))
    await h.rerender()
    expect(h.container.querySelector('.keys-state')?.textContent).toBe('')
    expect(h.emitted()['selection-change']?.at(-1)).toEqual([[]])
    const count = h.emitted()['selection-change']!.length
    click(h.container.querySelector('.clear-selection'))
    await h.rerender()
    expect(h.emitted()['selection-change']).toHaveLength(count)

    click(h.container.querySelector('.set-keys-13'))
    await h.rerender()
    expect(isChecked(rowsOf(h.container)[0]!)).toBe(true)
    expect(isChecked(rowsOf(h.container)[2]!)).toBe(true)
    click(h.container.querySelector('.set-keys-empty'))
    await h.rerender()
    expect(rowsOf(h.container).every((row) => !isChecked(row))).toBe(true)
    h.unmount()
  })

  it('受控模式：未知键保留在 update 载荷，selection-change 仅包含可解析行', async () => {
    const h = mountVapor(FitTable, {
      props: { data, columns: selectionColumns, rowKey: 'id', selectedRowKeys: [999] },
    })
    click(rowsOf(h.container)[0]!.querySelector('.fit-checkbox'))
    await h.rerender()
    expect(h.emitted()['update:selectedRowKeys']).toEqual([[[999, 1]]])
    expect(h.emitted()['selection-change']).toEqual([[[data[0]!]]])
    expect(h.emitted().select).toEqual([[[data[0]!], data[0]!]])
    h.unmount()
  })

  it('非受控模式保持既有行为，同时发出 update:selectedRowKeys 便于 v-model 初始 undefined', async () => {
    const h = mountVapor(FitTable, {
      props: {
        data,
        columns: selectionColumns,
        rowKey: 'id',
        'onUpdate:selectedRowKeys': () => {},
      },
    })
    click(rowsOf(h.container)[0]!.querySelector('.fit-checkbox'))
    await h.rerender()
    expect(h.emitted()['selection-change']).toEqual([[[data[0]!]]])
    expect(h.emitted().select).toEqual([[[data[0]!], data[0]!]])
    expect(h.emitted()['update:selectedRowKeys']).toEqual([[[1]]])
    expect(isChecked(rowsOf(h.container)[0]!)).toBe(true)
    h.unmount()
  })
})

describe('FitTable 受控选择边界', () => {
  it('selectedRowKeys 重复键去重；无可选行时受控全选不重复发事件', async () => {
    const h = mountVapor(FitTable, {
      props: { data, columns: selectionColumns, rowKey: 'id', selectedRowKeys: [1, 1] },
    })
    expect(isChecked(rowsOf(h.container)[0]!)).toBe(true)
    click(rowsOf(h.container)[1]!.querySelector('.fit-checkbox'))
    await h.rerender()
    expect(h.emitted()['update:selectedRowKeys']).toEqual([[[1, 2]]])
    h.unmount()

    const noneColumns: FitTableColumn[] = [
      { key: 'sel', type: 'selection', selectable: () => false },
      ...columns,
    ]
    const none = mountVapor(FitTable, {
      props: {
        data,
        columns: noneColumns,
        rowKey: 'id',
        selectedRowKeys: [1],
        'onUpdate:selectedRowKeys': () => {},
      },
    })
    click(none.container.querySelector('thead .fit-checkbox'))
    await none.rerender()
    expect(none.emitted()['select-all']).toBeUndefined()
    expect(none.emitted()['selection-change']).toBeUndefined()
    expect(none.emitted()['update:selectedRowKeys']).toBeUndefined()
    none.unmount()
  })
})
