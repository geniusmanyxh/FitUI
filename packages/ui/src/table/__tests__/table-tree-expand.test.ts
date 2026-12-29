import { describe, expect, it, vi } from 'vitest'
import type { Block } from 'vue'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import FitTable from '../table.vue'
import ExpandHost from './expand-host.vue'
import type { FitTableColumn, FitTableRow, FitTableTreeConfig } from '../types'

const treeData: FitTableRow[] = [
  {
    id: 1,
    name: '总部',
    dept: '管理',
    order: 2,
    children: [
      {
        id: 11,
        name: '研发部',
        dept: '研发',
        order: 2,
        children: [
          { id: 111, name: '前端组', dept: '研发', order: 2 },
          { id: 112, name: '后端组', dept: '研发', order: 1 },
        ],
      },
      { id: 12, name: '市场部', dept: '市场', order: 1 },
    ],
  },
  {
    id: 2,
    name: '分部',
    dept: '管理',
    order: 1,
    children: [{ id: 21, name: '销售部', dept: '销售', order: 1 }],
  },
  { id: 3, name: '独立', dept: '其他', order: 3 },
]

const treeColumns: FitTableColumn[] = [
  { key: 'sel', type: 'selection', width: 48 },
  { key: 'name', label: '名称', minWidth: 160 },
  { key: 'dept', label: '部门', width: 100 },
  { key: 'order', label: '排序', width: 80, sortable: true },
]

const expandColumns: FitTableColumn[] = [
  { key: 'expand', type: 'expand', width: 48 },
  { key: 'name', label: '名称', minWidth: 120 },
  { key: 'age', label: '年龄', width: 80 },
  { key: 'city', label: '城市' },
]
const expandData: FitTableRow[] = [
  { id: 1, name: '张三', age: 25, city: '北京' },
  { id: 2, name: '李四', age: 30, city: '上海' },
  { id: 3, name: '王五', age: 28, city: '广州' },
]

function rowsOf(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>('.fit-table__row'))
}
function click(node: Element | null | undefined): void {
  ;(node as HTMLElement).click()
}
function el(tag: string, text: string): Block {
  const node = document.createElement(tag)
  node.textContent = text
  return node as unknown as Block
}
function rowNames(container: HTMLElement): string[] {
  return rowsOf(container).map((row) => {
    const cell = row.querySelector<HTMLElement>('.fit-table__tree-cell')
    return cell?.textContent?.trim() ?? ''
  })
}

describe('FitTable 树形数据', () => {
  it('展开/收起、子节点缩进与 expand-change；默认仅显示顶层行', async () => {
    const h = mountVapor(FitTable, {
      props: {
        data: treeData,
        columns: treeColumns,
        rowKey: 'id',
        tree: {},
        'onUpdate:expandedRowKeys': () => {},
      },
    })
    expect(rowsOf(h.container)).toHaveLength(3)
    expect(rowNames(h.container)).toEqual(['总部', '分部', '独立'])
    const firstToggle = rowsOf(h.container)[0]!.querySelector<HTMLElement>(
      '.fit-table__tree-toggle',
    )
    expect(firstToggle).not.toBeNull()
    expect(firstToggle!.getAttribute('aria-expanded')).toBe('false')
    expect(firstToggle!.getAttribute('aria-label')).toBe('展开第 1 行')
    expect(rowsOf(h.container)[2]!.querySelector('.fit-table__tree-toggle')).toBeNull()

    click(firstToggle)
    await h.rerender()
    expect(rowNames(h.container)).toEqual(['总部', '研发部', '市场部', '分部', '独立'])
    expect(h.emitted()['expand-change']).toEqual([[[1], treeData[0]!, true]])
    expect(h.emitted()['update:expandedRowKeys']).toEqual([[[1]]])
    const treeCells = Array.from(h.container.querySelectorAll<HTMLElement>('.fit-table__tree-cell'))
    expect(treeCells[0]!.style.getPropertyValue('--_fit-table-tree-depth')).toBe('0')
    expect(treeCells[1]!.style.getPropertyValue('--_fit-table-tree-depth')).toBe('1')
    expect(treeCells[2]!.style.getPropertyValue('--_fit-table-tree-depth')).toBe('1')
    expect(treeCells[3]!.style.getPropertyValue('--_fit-table-tree-depth')).toBe('0')
    const expandedToggle = rowsOf(h.container)[0]!.querySelector<HTMLElement>(
      '.fit-table__tree-toggle',
    )!
    expect(expandedToggle.getAttribute('aria-expanded')).toBe('true')
    expect(expandedToggle.getAttribute('aria-label')).toBe('收起第 1 行')

    click(rowsOf(h.container)[1]!.querySelector('.fit-table__tree-toggle'))
    await h.rerender()
    expect(rowNames(h.container)).toEqual([
      '总部',
      '研发部',
      '前端组',
      '后端组',
      '市场部',
      '分部',
      '独立',
    ])
    expect(h.emitted()['expand-change']?.at(-1)).toEqual([
      [1, 11],
      (treeData[0]!.children as FitTableRow[])[0]!,
      true,
    ])
    const depth2 = h.container.querySelectorAll<HTMLElement>('.fit-table__tree-cell')[2]!
    expect(depth2.style.getPropertyValue('--_fit-table-tree-depth')).toBe('2')

    // 收起父节点：子节点键保留，重新展开恢复子级展开态
    click(rowsOf(h.container)[0]!.querySelector('.fit-table__tree-toggle'))
    await h.rerender()
    expect(rowNames(h.container)).toEqual(['总部', '分部', '独立'])
    expect(h.emitted()['expand-change']?.at(-1)).toEqual([[11], treeData[0]!, false])
    click(rowsOf(h.container)[0]!.querySelector('.fit-table__tree-toggle'))
    await h.rerender()
    expect(rowNames(h.container)).toEqual([
      '总部',
      '研发部',
      '前端组',
      '后端组',
      '市场部',
      '分部',
      '独立',
    ])
    h.unmount()
  })

  it('受控 expandedRowKeys（v-model:expandedRowKeys）：外部键集合驱动展开态', async () => {
    const h = mountVapor(ExpandHost, {
      props: {
        data: treeData,
        columns: treeColumns,
        initialKeys: [1],
        tree: {},
        'onUpdate:expandedRowKeys': () => {},
      },
    })
    expect(rowsOf(h.container)).toHaveLength(5)
    expect(h.container.querySelector('.keys-state')?.textContent).toBe('1')
    click(rowsOf(h.container)[1]!.querySelector('.fit-table__tree-toggle'))
    await h.rerender()
    expect(h.container.querySelector('.keys-state')?.textContent).toBe('1,11')
    expect(h.emitted()['expand-change']?.at(-1)).toEqual([
      [1, 11],
      (treeData[0]!.children as FitTableRow[])[0]!,
      true,
    ])
    expect(h.emitted()['update:expandedRowKeys']?.at(-1)).toEqual([[1, 11]])

    click(h.container.querySelector('.set-keys-2'))
    await h.rerender()
    expect(h.container.querySelector('.keys-state')?.textContent).toBe('2')
    expect(rowNames(h.container)).toEqual(['总部', '分部', '销售部', '独立'])

    click(rowsOf(h.container)[1]!.querySelector('.fit-table__tree-toggle'))
    await h.rerender()
    expect(h.container.querySelector('.keys-state')?.textContent).toBe('')
    expect(rowNames(h.container)).toEqual(['总部', '分部', '独立'])
    h.unmount()
  })

  it('非受控 defaultExpandedRowKeys 初始展开；prop 变化同步内部状态', async () => {
    const h = mountVapor(FitTable, {
      props: {
        data: treeData,
        columns: treeColumns,
        rowKey: 'id',
        tree: {},
        defaultExpandedRowKeys: [2],
      },
    })
    expect(rowNames(h.container)).toEqual(['总部', '分部', '销售部', '独立'])
    click(rowsOf(h.container)[0]!.querySelector('.fit-table__tree-toggle'))
    await h.rerender()
    expect(h.emitted()['expand-change']?.at(-1)).toEqual([[2, 1], treeData[0]!, true])
    await h.setProps({ defaultExpandedRowKeys: [1] })
    expect(rowNames(h.container)).toEqual(['总部', '研发部', '市场部', '分部', '独立'])
    h.unmount()
  })

  it('自定义 childrenKey 与 hasChildrenKey', async () => {
    const data: FitTableRow[] = [
      { id: 1, name: '根', nodes: [{ id: 2, name: '子' }] },
      { id: 3, name: '空', nodes: [] },
    ]
    const h = mountVapor(FitTable, {
      props: {
        data,
        columns: [{ key: 'name', label: '名称' }],
        rowKey: 'id',
        tree: { childrenKey: 'nodes' },
      },
    })
    expect(rowsOf(h.container)).toHaveLength(2)
    click(rowsOf(h.container)[0]!.querySelector('.fit-table__tree-toggle'))
    await h.rerender()
    expect(rowsOf(h.container)).toHaveLength(3)
    expect(rowsOf(h.container)[1]!.textContent).toContain('子')
    h.unmount()
  })

  it('懒加载：展开立即进入行内加载态，Promise 完成后渲染子节点并缓存；收起再展开不重复加载', async () => {
    let resolveLoad: ((rows: FitTableRow[]) => void) | null = null
    const load = vi.fn(
      () =>
        new Promise<FitTableRow[]>((resolve) => {
          resolveLoad = resolve
        }),
    )
    const lazyData: FitTableRow[] = [
      { id: 1, name: '根', hasChildren: true },
      { id: 2, name: '叶子', hasChildren: false },
    ]
    const tree: FitTableTreeConfig = { lazy: true, hasChildrenKey: 'hasChildren', load }
    const h = mountVapor(FitTable, {
      props: { data: lazyData, columns: [{ key: 'name', label: '名称' }], rowKey: 'id', tree },
    })
    expect(rowsOf(h.container)[1]!.querySelector('.fit-table__tree-toggle')).toBeNull()
    const toggle = rowsOf(h.container)[0]!.querySelector<HTMLElement>('.fit-table__tree-toggle')!
    click(toggle)
    await h.rerender()
    expect(load).toHaveBeenCalledTimes(1)
    expect(load).toHaveBeenCalledWith(lazyData[0])
    expect(h.emitted()['expand-change']).toEqual([[[1], lazyData[0]!, true]])
    const loadingToggle = rowsOf(h.container)[0]!.querySelector<HTMLElement>(
      '.fit-table__tree-toggle',
    )!
    expect(loadingToggle.classList.contains('is-loading')).toBe(true)
    expect(loadingToggle.getAttribute('aria-busy')).toBe('true')
    expect(rowsOf(h.container)[0]!.classList.contains('is-tree-loading')).toBe(true)
    expect(rowsOf(h.container)).toHaveLength(2)

    resolveLoad!([
      { id: 11, name: '子一' },
      { id: 12, name: '子二' },
    ])
    await Promise.resolve()
    await h.rerender()
    expect(rowsOf(h.container)).toHaveLength(4)
    expect(rowsOf(h.container)[1]!.textContent).toContain('子一')
    expect(rowsOf(h.container)[0]!.classList.contains('is-tree-loading')).toBe(false)
    expect(
      rowsOf(h.container)[0]!
        .querySelector('.fit-table__tree-toggle')!
        .classList.contains('is-loading'),
    ).toBe(false)

    click(rowsOf(h.container)[0]!.querySelector('.fit-table__tree-toggle'))
    await h.rerender()
    expect(rowsOf(h.container)).toHaveLength(2)
    click(rowsOf(h.container)[0]!.querySelector('.fit-table__tree-toggle'))
    await h.rerender()
    expect(load).toHaveBeenCalledTimes(1)
    expect(rowsOf(h.container)).toHaveLength(4)
    h.unmount()
  })

  it('默认/受控展开键包含懒加载行时自动加载子节点', async () => {
    const load = vi.fn(() => Promise.resolve([{ id: 11, name: '默认子项' }]))
    const data: FitTableRow[] = [{ id: 1, name: '根', hasChildren: true }]
    const h = mountVapor(FitTable, {
      props: {
        data,
        columns: [{ key: 'name', label: '名称' }],
        rowKey: 'id',
        tree: { lazy: true, load },
        defaultExpandedRowKeys: [1],
      },
    })
    expect(load).toHaveBeenCalledTimes(1)
    await Promise.resolve()
    await h.rerender()
    expect(rowsOf(h.container)).toHaveLength(2)
    expect(rowsOf(h.container)[1]!.textContent).toContain('默认子项')
    h.unmount()

    const controlledLoad = vi.fn(() => Promise.resolve([{ id: 21, name: '受控子项' }]))
    const controlled = mountVapor(FitTable, {
      props: {
        data: [{ id: 2, name: '受控根', hasChildren: true }],
        columns: [{ key: 'name', label: '名称' }],
        rowKey: 'id',
        tree: { lazy: true, load: controlledLoad },
        expandedRowKeys: [],
      },
    })
    expect(controlledLoad).not.toHaveBeenCalled()
    await controlled.setProps({ expandedRowKeys: [2] })
    expect(controlledLoad).toHaveBeenCalledTimes(1)
    await Promise.resolve()
    await controlled.rerender()
    expect(rowsOf(controlled.container)).toHaveLength(2)
    expect(rowsOf(controlled.container)[1]!.textContent).toContain('受控子项')
    controlled.unmount()
  })

  it('懒加载同步返回数组立即生效；加载失败清理加载态且不产生未处理拒绝', async () => {
    const syncLoad = vi.fn(() => [{ id: 11, name: '同步子项' }])
    const syncData: FitTableRow[] = [{ id: 1, name: '根', hasChildren: true }]
    const sync = mountVapor(FitTable, {
      props: {
        data: syncData,
        columns: [{ key: 'name', label: '名称' }],
        rowKey: 'id',
        tree: { lazy: true, load: syncLoad },
      },
    })
    click(rowsOf(sync.container)[0]!.querySelector('.fit-table__tree-toggle'))
    await sync.rerender()
    expect(syncLoad).toHaveBeenCalledTimes(1)
    expect(rowsOf(sync.container)).toHaveLength(2)
    expect(rowsOf(sync.container)[1]!.textContent).toContain('同步子项')
    sync.unmount()

    const failingLoad = vi.fn(() => Promise.reject(new Error('network')))
    const fail = mountVapor(FitTable, {
      props: {
        data: syncData,
        columns: [{ key: 'name', label: '名称' }],
        rowKey: 'id',
        tree: { lazy: true, load: failingLoad },
      },
    })
    click(rowsOf(fail.container)[0]!.querySelector('.fit-table__tree-toggle'))
    await Promise.resolve()
    await Promise.resolve()
    await fail.rerender()
    expect(rowsOf(fail.container)[0]!.classList.contains('is-tree-loading')).toBe(false)
    expect(rowsOf(fail.container)).toHaveLength(1)
    fail.unmount()
  })

  it('懒加载中卸载组件：迟到响应被忽略且不抛错', async () => {
    let resolveLoad: ((rows: FitTableRow[]) => void) | null = null
    const load = vi.fn(
      () =>
        new Promise<FitTableRow[]>((resolve) => {
          resolveLoad = resolve
        }),
    )
    const h = mountVapor(FitTable, {
      props: {
        data: [{ id: 1, name: '根', hasChildren: true }],
        columns: [{ key: 'name', label: '名称' }],
        rowKey: 'id',
        tree: { lazy: true, load },
      },
    })
    click(rowsOf(h.container)[0]!.querySelector('.fit-table__tree-toggle'))
    await h.rerender()
    h.unmount()
    resolveLoad!([{ id: 11, name: '迟到' }])
    await Promise.resolve()
    expect(load).toHaveBeenCalledTimes(1)
  })

  it('树形选择与行点击作用于可见行：全选仅当前可见行，隐藏子节点不可命令式选中', async () => {
    const h = mountVapor(FitTable, {
      props: { data: treeData, columns: treeColumns, rowKey: 'id', tree: {} },
    })
    click(rowsOf(h.container)[0]!.querySelector('.fit-table__tree-toggle'))
    await h.rerender()
    expect(rowsOf(h.container)).toHaveLength(5)
    click(rowsOf(h.container)[1]!.querySelector('.fit-checkbox'))
    await h.rerender()
    expect(h.emitted()['selection-change']?.at(-1)).toEqual([
      [(treeData[0]!.children as FitTableRow[])[0]!],
    ])
    click(rowsOf(h.container)[1]!)
    await h.rerender()
    expect(h.emitted()['row-click']?.at(-1)).toEqual([
      (treeData[0]!.children as FitTableRow[])[0]!,
      1,
    ])

    click(h.container.querySelector('thead .fit-checkbox'))
    await h.rerender()
    const selected = h.emitted()['select-all']?.at(-1)?.[0] as FitTableRow[]
    expect(selected.map((row) => row.id)).toEqual([11, 1, 12, 2, 3])
    expect(selected.some((row) => row.id === 21)).toBe(false)
    h.unmount()
  })

  it('树形本地排序作用于每一层级；remoteSort 下不重排', async () => {
    const h = mountVapor(FitTable, {
      props: { data: treeData, columns: treeColumns, rowKey: 'id', tree: {} },
    })
    click(rowsOf(h.container)[0]!.querySelector('.fit-table__tree-toggle'))
    await h.rerender()
    click(rowsOf(h.container)[1]!.querySelector('.fit-table__tree-toggle'))
    await h.rerender()
    const orderTh = h.container.querySelectorAll<HTMLElement>('.fit-table__header-cell')[3]!
    click(orderTh)
    await h.rerender()
    expect(rowNames(h.container)).toEqual([
      '分部',
      '总部',
      '市场部',
      '研发部',
      '后端组',
      '前端组',
      '独立',
    ])
    h.unmount()

    const remote = mountVapor(FitTable, {
      props: { data: treeData, columns: treeColumns, rowKey: 'id', tree: {}, remoteSort: true },
    })
    click(remote.container.querySelector('.fit-table__sort-trigger'))
    await remote.rerender()
    expect(rowNames(remote.container)).toEqual(['总部', '分部', '独立'])
    expect(remote.emitted()['sort-change']).toEqual([[{ prop: 'order', order: 'ascending' }]])
    remote.unmount()
  })
})

describe('FitTable 行展开', () => {
  it('展开列按钮、#expand 插槽跨全部列、rowExpandable 禁用与 expand-change', async () => {
    const h = mountVapor(FitTable, {
      props: {
        data: expandData,
        columns: expandColumns,
        rowKey: 'id',
        rowExpandable: (row: FitTableRow) => row.id !== 3,
        'onUpdate:expandedRowKeys': () => {},
      },
      slots: {
        expand: (p?: unknown) => {
          const { row, index } = p as { row: FitTableRow; index: number }
          return el('span', `${String(row.name)}#${index}`)
        },
      },
    })
    const triggers = () =>
      Array.from(h.container.querySelectorAll<HTMLButtonElement>('.fit-table__expand-trigger'))
    expect(triggers()).toHaveLength(3)
    expect(triggers()[0]!.getAttribute('aria-expanded')).toBe('false')
    expect(triggers()[0]!.getAttribute('aria-label')).toBe('展开第 1 行')
    expect(triggers()[2]!.disabled).toBe(true)
    expect(h.container.querySelector('.fit-table__expand-row')).toBeNull()

    click(triggers()[0])
    await h.rerender()
    const detail = h.container.querySelector<HTMLElement>('.fit-table__expand-row')
    expect(detail).not.toBeNull()
    expect(detail!.querySelector('td')!.getAttribute('colspan')).toBe('4')
    expect(detail!.textContent).toContain('张三#0')
    expect(triggers()[0]!.getAttribute('aria-expanded')).toBe('true')
    expect(triggers()[0]!.getAttribute('aria-label')).toBe('收起第 1 行')
    expect(h.emitted()['expand-change']).toEqual([[[1], expandData[0]!, true]])
    expect(h.emitted()['update:expandedRowKeys']).toEqual([[[1]]])

    click(triggers()[2])
    await h.rerender()
    expect(h.emitted()['expand-change']).toHaveLength(1)
    expect(h.container.querySelectorAll('.fit-table__expand-row')).toHaveLength(1)

    click(triggers()[0])
    await h.rerender()
    expect(h.container.querySelector('.fit-table__expand-row')).toBeNull()
    expect(h.emitted()['expand-change']?.at(-1)).toEqual([[], expandData[0]!, false])
    h.unmount()
  })

  it('受控 expandedRowKeys 驱动行展开；rowExpandable=false 的行即使键存在也不渲染详情', async () => {
    const h = mountVapor(ExpandHost, {
      props: {
        data: expandData,
        columns: expandColumns,
        initialKeys: [1],
        'onUpdate:expandedRowKeys': () => {},
      },
    })
    expect(h.container.querySelectorAll('.fit-table__expand-row')).toHaveLength(1)
    expect(h.container.querySelector('.fit-table__expand-row')?.textContent).toContain('张三#0')
    click(rowsOf(h.container)[1]!.querySelector<HTMLElement>('.fit-table__expand-trigger'))
    await h.rerender()
    expect(h.container.querySelector('.keys-state')?.textContent).toBe('1,2')
    expect(h.container.querySelectorAll('.fit-table__expand-row')).toHaveLength(2)
    expect(h.emitted()['expand-change']?.at(-1)).toEqual([[1, 2], expandData[1]!, true])

    click(h.container.querySelector('.set-keys-2'))
    await h.rerender()
    expect(h.container.querySelectorAll('.fit-table__expand-row')).toHaveLength(1)
    expect(h.container.querySelector('.fit-table__expand-row')?.textContent).toContain('李四#1')
    click(h.container.querySelector('.set-keys-empty'))
    await h.rerender()
    expect(h.container.querySelector('.fit-table__expand-row')).toBeNull()
    h.unmount()

    const restricted = mountVapor(FitTable, {
      props: {
        data: expandData,
        columns: expandColumns,
        rowKey: 'id',
        expandedRowKeys: [3],
        rowExpandable: (row: FitTableRow) => row.id !== 3,
      },
    })
    expect(restricted.container.querySelector('.fit-table__expand-row')).toBeNull()
    const trigger = rowsOf(restricted.container)[2]!.querySelector<HTMLButtonElement>(
      '.fit-table__expand-trigger',
    )!
    expect(trigger.disabled).toBe(true)
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
    restricted.unmount()
  })

  it('非受控 defaultExpandedRowKeys 初始展开详情行', () => {
    const h = mountVapor(FitTable, {
      props: {
        data: expandData,
        columns: expandColumns,
        rowKey: 'id',
        defaultExpandedRowKeys: [2],
      },
      slots: {
        expand: (p?: unknown) => {
          const { row } = p as { row: FitTableRow }
          return el('span', `详情:${String(row.name)}`)
        },
      },
    })
    const detail = h.container.querySelector('.fit-table__expand-row')
    expect(detail?.textContent).toContain('详情:李四')
    expect(
      rowsOf(h.container)[1]!
        .querySelector('.fit-table__expand-trigger')!
        .getAttribute('aria-expanded'),
    ).toBe('true')
    h.unmount()
  })

  it('树形与行展开共用 expandedRowKeys：展开同一行同时显示子节点与详情行', async () => {
    const cols: FitTableColumn[] = [{ key: 'expand', type: 'expand', width: 48 }, ...treeColumns]
    const h = mountVapor(FitTable, {
      props: { data: treeData, columns: cols, rowKey: 'id', tree: {} },
      slots: {
        expand: (p?: unknown) => {
          const { row } = p as { row: FitTableRow }
          return el('span', `详情:${String(row.name)}`)
        },
      },
    })
    click(rowsOf(h.container)[0]!.querySelector('.fit-table__tree-toggle'))
    await h.rerender()
    expect(h.container.querySelector('.fit-table__expand-row')?.textContent).toContain('详情:总部')
    expect(rowsOf(h.container)).toHaveLength(5)
    expect(h.emitted()['expand-change']).toEqual([[[1], treeData[0]!, true]])
    h.unmount()
  })
})

describe('FitTable 树形与行展开边界', () => {
  it('树形字符串排序（含相等值）覆盖字符串比较分支', async () => {
    const data: FitTableRow[] = [
      {
        id: 1,
        name: 'b',
        children: [
          { id: 11, name: 'd' },
          { id: 12, name: 'c' },
        ],
      },
      { id: 2, name: 'a' },
      { id: 3, name: 'b' },
    ]
    const cols: FitTableColumn[] = [{ key: 'name', label: '名称', sortable: true }]
    const h = mountVapor(FitTable, {
      props: { data, columns: cols, rowKey: 'id', tree: {}, defaultExpandedRowKeys: [1] },
    })
    click(h.container.querySelector('.fit-table__sort-trigger'))
    await h.rerender()
    expect(rowNames(h.container)).toEqual(['a', 'b', 'c', 'd', 'b'])
    click(h.container.querySelector('.fit-table__sort-trigger'))
    await h.rerender()
    expect(rowNames(h.container)).toEqual(['b', 'd', 'c', 'b', 'a'])
    h.unmount()
  })

  it('受控 expandedRowKeys 重复键去重；受控行展开禁用行 dispatchEvent 不触发', async () => {
    const h = mountVapor(FitTable, {
      props: {
        data: expandData,
        columns: expandColumns,
        rowKey: 'id',
        expandedRowKeys: [1, 1],
        rowExpandable: (row: FitTableRow) => row.id !== 3,
        'onUpdate:expandedRowKeys': () => {},
      },
    })
    expect(h.container.querySelectorAll('.fit-table__expand-row')).toHaveLength(1)
    const disabled = rowsOf(h.container)[2]!.querySelector<HTMLButtonElement>(
      '.fit-table__expand-trigger',
    )!
    disabled.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await h.rerender()
    expect(h.emitted()['expand-change']).toBeUndefined()
    h.unmount()
  })

  it('懒加载行已有 children 数组时不调用 load；同步抛错清理加载态', async () => {
    const load = vi.fn(() => [{ id: 99, name: '不应加载' }])
    const withChildren: FitTableRow[] = [
      { id: 1, name: '根', hasChildren: true, children: [{ id: 11, name: '已有子项' }] },
    ]
    const h = mountVapor(FitTable, {
      props: {
        data: withChildren,
        columns: [{ key: 'name', label: '名称' }],
        rowKey: 'id',
        tree: { lazy: true, load },
      },
    })
    click(rowsOf(h.container)[0]!.querySelector('.fit-table__tree-toggle'))
    await h.rerender()
    expect(load).not.toHaveBeenCalled()
    expect(rowsOf(h.container)).toHaveLength(2)
    expect(rowsOf(h.container)[1]!.textContent).toContain('已有子项')
    h.unmount()

    const throwing = vi.fn(() => {
      throw new Error('sync fail')
    })
    const fail = mountVapor(FitTable, {
      props: {
        data: [{ id: 1, name: '根', hasChildren: true }],
        columns: [{ key: 'name', label: '名称' }],
        rowKey: 'id',
        tree: { lazy: true, load: throwing },
      },
    })
    click(rowsOf(fail.container)[0]!.querySelector('.fit-table__tree-toggle'))
    await fail.rerender()
    expect(rowsOf(fail.container)[0]!.classList.contains('is-tree-loading')).toBe(false)
    expect(rowsOf(fail.container)).toHaveLength(1)
    fail.unmount()
  })
})
