import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import FitTable from '../table.vue'
import type { FitTableColumn, FitTableRow } from '../types'

const data: FitTableRow[] = [
  { id: 1, name: '张三', age: 25, city: '北京', action: '编辑' },
  { id: 2, name: '李四', age: 30, city: '上海', action: '编辑' },
  { id: 3, name: '王五', age: 28, city: '广州', action: '编辑' },
]

const fixedColumns: FitTableColumn[] = [
  { key: 'sel', type: 'selection', fixed: 'left', width: 48 },
  { key: 'no', type: 'index', fixed: 'left', width: 56 },
  { key: 'name', label: '姓名', fixed: 'left', width: 120 },
  { key: 'age', label: '年龄', width: 100 },
  { key: 'city', label: '城市', width: 140 },
  { key: 'action', label: '操作', fixed: 'right', width: 100 },
]

function headersOf(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>('thead th'))
}
function rowsOf(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>('.fit-table__row'))
}
function cellsOf(row: HTMLElement): HTMLElement[] {
  return Array.from(row.querySelectorAll<HTMLElement>('td'))
}
function pointer(type: string, clientX: number, target: EventTarget = window): void {
  target.dispatchEvent(new MouseEvent(type, { clientX, button: 0, bubbles: true }))
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('FitTable 固定列', () => {
  it('左/右固定列：sticky 类名、偏移计算、表头与表体对齐、分隔阴影边缘类', () => {
    const h = mountVapor(FitTable, { props: { data, columns: fixedColumns, rowKey: 'id' } })
    const ths = headersOf(h.container)
    const cells = cellsOf(rowsOf(h.container)[0]!)

    expect(ths[0]!.classList.contains('is-fixed-left')).toBe(true)
    expect(ths[1]!.classList.contains('is-fixed-left')).toBe(true)
    expect(ths[2]!.classList.contains('is-fixed-left')).toBe(true)
    expect(ths[2]!.classList.contains('is-fixed-left-edge')).toBe(true)
    expect(ths[0]!.classList.contains('is-fixed-left-edge')).toBe(false)
    expect(ths[3]!.classList.contains('is-fixed-left')).toBe(false)
    expect(ths[4]!.classList.contains('is-fixed-left')).toBe(false)
    expect(ths[5]!.classList.contains('is-fixed-right')).toBe(true)
    expect(ths[5]!.classList.contains('is-fixed-right-edge')).toBe(true)

    expect(ths[0]!.style.left).toBe('0px')
    expect(ths[1]!.style.left).toBe('48px')
    expect(ths[2]!.style.left).toBe('104px')
    expect(ths[5]!.style.right).toBe('0px')
    expect(ths[3]!.style.left).toBe('')
    expect(ths[4]!.style.right).toBe('')

    // 表头与表体固定列偏移一致
    expect(cells[0]!.style.left).toBe('0px')
    expect(cells[1]!.style.left).toBe('48px')
    expect(cells[2]!.style.left).toBe('104px')
    expect(cells[5]!.style.right).toBe('0px')
    expect(cells[2]!.classList.contains('is-fixed-left-edge')).toBe(true)
    expect(cells[5]!.classList.contains('is-fixed-right-edge')).toBe(true)
    expect(cells[0]!.classList.contains('is-fixed-left')).toBe(true)
    expect(cells[5]!.classList.contains('is-fixed-right')).toBe(true)
    h.unmount()
  })

  it('多列右固定：偏移从右向左累加，最左的右固定列带分隔阴影', () => {
    const cols: FitTableColumn[] = [
      { key: 'name', label: '姓名', width: 120 },
      { key: 'age', label: '年龄', width: 100 },
      { key: 'city', label: '城市', fixed: 'right', width: 80 },
      { key: 'action', label: '操作', fixed: 'right', width: 100 },
    ]
    const h = mountVapor(FitTable, { props: { data, columns: cols, rowKey: 'id' } })
    const ths = headersOf(h.container)
    expect(ths[2]!.style.right).toBe('100px')
    expect(ths[3]!.style.right).toBe('0px')
    expect(ths[2]!.classList.contains('is-fixed-right-edge')).toBe(true)
    expect(ths[3]!.classList.contains('is-fixed-right-edge')).toBe(false)
    h.unmount()
  })

  it('固定列与合计行组合：tfoot 单元格同样应用固定类与偏移', () => {
    const h = mountVapor(FitTable, {
      props: { data, columns: fixedColumns, rowKey: 'id', showSummary: true },
    })
    const footCells = Array.from(h.container.querySelectorAll<HTMLElement>('tfoot td'))
    expect(footCells[0]!.classList.contains('is-fixed-left')).toBe(true)
    expect(footCells[2]!.style.left).toBe('104px')
    expect(footCells[5]!.classList.contains('is-fixed-right')).toBe(true)
    expect(footCells[5]!.style.right).toBe('0px')
    h.unmount()
  })

  it('固定列无表头（showHeader=false）时表体仍按声明宽度计算偏移', () => {
    const h = mountVapor(FitTable, {
      props: { data, columns: fixedColumns, rowKey: 'id', showHeader: false },
    })
    const cells = cellsOf(rowsOf(h.container)[0]!)
    expect(cells[2]!.style.left).toBe('104px')
    expect(cells[5]!.style.right).toBe('0px')
    h.unmount()
  })

  it('ResizeObserver 测量实际列宽后更新固定列偏移（覆盖测量分支）', async () => {
    const callbacks: (() => void)[] = []
    class FakeResizeObserver {
      constructor(callback: () => void) {
        callbacks.push(callback)
      }
      observe(): void {}
      disconnect(): void {}
      unobserve(): void {}
    }
    vi.stubGlobal('ResizeObserver', FakeResizeObserver)
    const h = mountVapor(FitTable, { props: { data, columns: fixedColumns, rowKey: 'id' } })
    const ths = headersOf(h.container)
    const widths = [50, 60, 130, 100, 140, 110]
    ths.forEach((th, index) => {
      th.getBoundingClientRect = () =>
        ({
          width: widths[index] ?? 0,
          height: 40,
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          x: 0,
          y: 0,
          toJSON: () => ({}),
        }) as DOMRect
    })
    expect(callbacks.length).toBeGreaterThan(0)
    callbacks.at(-1)!()
    await h.rerender()
    const updated = headersOf(h.container)
    expect(updated[1]!.style.left).toBe('50px')
    expect(updated[2]!.style.left).toBe('110px')
    expect(updated[5]!.style.right).toBe('0px')
    h.unmount()
  })
})

describe('FitTable 列宽调整', () => {
  const resizeColumns: FitTableColumn[] = [
    { key: 'name', label: '姓名', width: 140, minWidth: 80, resizable: true },
    { key: 'age', label: '年龄', width: 100, resizable: true },
    { key: 'city', label: '城市', width: 160 },
  ]

  it('可调整列渲染可访问手柄：role=separator、本地化 aria-label、aria 值与 tabindex', () => {
    const h = mountVapor(FitTable, { props: { data, columns: resizeColumns, rowKey: 'id' } })
    const ths = headersOf(h.container)
    const nameHandle = ths[0]!.querySelector<HTMLElement>('.fit-table__resize-handle')
    const ageHandle = ths[1]!.querySelector<HTMLElement>('.fit-table__resize-handle')
    expect(nameHandle).not.toBeNull()
    expect(ageHandle).not.toBeNull()
    expect(ths[2]!.querySelector('.fit-table__resize-handle')).toBeNull()
    expect(nameHandle!.getAttribute('role')).toBe('separator')
    expect(nameHandle!.getAttribute('aria-orientation')).toBe('vertical')
    expect(nameHandle!.getAttribute('aria-label')).toBe('调整姓名列宽')
    expect(nameHandle!.getAttribute('aria-valuenow')).toBe('140')
    expect(nameHandle!.getAttribute('aria-valuemin')).toBe('80')
    expect(nameHandle!.getAttribute('tabindex')).toBe('0')
    expect(ageHandle!.getAttribute('aria-label')).toBe('调整年龄列宽')
    expect(ageHandle!.getAttribute('aria-valuenow')).toBe('100')
    expect(ageHandle!.getAttribute('aria-valuemin')).toBe('48')
    h.unmount()
  })

  it('指针拖动实时更新列宽并发出 column-resize；最小宽度钳制；pointerup 结束拖拽', async () => {
    const h = mountVapor(FitTable, { props: { data, columns: resizeColumns, rowKey: 'id' } })
    const handle = headersOf(h.container)[0]!.querySelector<HTMLElement>(
      '.fit-table__resize-handle',
    )!
    const root = h.container.querySelector<HTMLElement>('.fit-table')!
    pointer('pointerdown', 200, handle)
    await h.rerender()
    expect(root.classList.contains('is-resizing')).toBe(true)

    pointer('pointermove', 260)
    await h.rerender()
    expect(h.emitted()['column-resize']).toEqual([[{ key: 'name', width: 200 }]])
    expect(h.container.querySelectorAll<HTMLElement>('colgroup col')[0]!.style.width).toBe('200px')
    expect(headersOf(h.container)[0]!.style.minWidth).toBe('200px')
    expect(
      headersOf(h.container)[0]!
        .querySelector('.fit-table__resize-handle')!
        .getAttribute('aria-valuenow'),
    ).toBe('200')

    pointer('pointermove', 260)
    await h.rerender()
    expect(h.emitted()['column-resize']).toHaveLength(1)

    pointer('pointermove', 0)
    await h.rerender()
    expect(h.emitted()['column-resize']?.at(-1)).toEqual([{ key: 'name', width: 80 }])
    expect(headersOf(h.container)[0]!.style.minWidth).toBe('80px')

    pointer('pointerup', 0)
    await h.rerender()
    expect(root.classList.contains('is-resizing')).toBe(false)
    pointer('pointermove', 400)
    await h.rerender()
    expect(h.emitted()['column-resize']).toHaveLength(2)
    h.unmount()
  })

  it('缺省最小宽度 48px：拖动到负值仍钳制在 48px', async () => {
    const h = mountVapor(FitTable, { props: { data, columns: resizeColumns, rowKey: 'id' } })
    const handle = headersOf(h.container)[1]!.querySelector<HTMLElement>(
      '.fit-table__resize-handle',
    )!
    pointer('pointerdown', 100, handle)
    pointer('pointermove', -500)
    await h.rerender()
    expect(h.emitted()['column-resize']).toEqual([[{ key: 'age', width: 48 }]])
    pointer('pointerup', -500)
    h.unmount()
  })

  it('键盘 ArrowLeft/ArrowRight 调整列宽（步长 10px，钳制最小宽度，其他键忽略）', async () => {
    const h = mountVapor(FitTable, { props: { data, columns: resizeColumns, rowKey: 'id' } })
    const handle = headersOf(h.container)[0]!.querySelector<HTMLElement>(
      '.fit-table__resize-handle',
    )!
    handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
    await h.rerender()
    expect(h.emitted()['column-resize']).toEqual([[{ key: 'name', width: 150 }]])
    handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }))
    await h.rerender()
    expect(h.emitted()['column-resize']?.at(-1)).toEqual([{ key: 'name', width: 140 }])
    handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    await h.rerender()
    expect(h.emitted()['column-resize']).toHaveLength(2)

    const ageHandle = headersOf(h.container)[1]!.querySelector<HTMLElement>(
      '.fit-table__resize-handle',
    )!
    for (let i = 0; i < 10; i++) {
      ageHandle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }))
    }
    await h.rerender()
    expect(h.emitted()['column-resize']?.at(-1)).toEqual([{ key: 'age', width: 48 }])
    h.unmount()
  })

  it('拖动手柄不触发表头点击/排序；点击手柄不冒泡', async () => {
    const sortable: FitTableColumn[] = [
      { key: 'name', label: '姓名', width: 140, resizable: true, sortable: true },
      { key: 'age', label: '年龄', width: 100 },
    ]
    const h = mountVapor(FitTable, { props: { data, columns: sortable, rowKey: 'id' } })
    const handle = headersOf(h.container)[0]!.querySelector<HTMLElement>(
      '.fit-table__resize-handle',
    )!
    handle.click()
    await h.rerender()
    expect(h.emitted()['header-click']).toBeUndefined()
    expect(h.emitted().sort).toBeUndefined()
    pointer('pointerdown', 100, handle)
    pointer('pointerup', 100)
    h.unmount()
  })

  it('固定列调整宽度后后续固定列偏移同步更新', async () => {
    const cols: FitTableColumn[] = [
      { key: 'name', label: '姓名', fixed: 'left', width: 120, resizable: true },
      { key: 'age', label: '年龄', fixed: 'left', width: 100 },
      { key: 'city', label: '城市', width: 200 },
    ]
    const h = mountVapor(FitTable, { props: { data, columns: cols, rowKey: 'id' } })
    expect(headersOf(h.container)[1]!.style.left).toBe('120px')
    const handle = headersOf(h.container)[0]!.querySelector<HTMLElement>(
      '.fit-table__resize-handle',
    )!
    pointer('pointerdown', 100, handle)
    pointer('pointermove', 140)
    await h.rerender()
    expect(headersOf(h.container)[1]!.style.left).toBe('160px')
    pointer('pointerup', 140)
    h.unmount()
  })

  it('拖拽中卸载组件会清理 window 监听器（后续 pointermove 不再发事件）', async () => {
    const h = mountVapor(FitTable, { props: { data, columns: resizeColumns, rowKey: 'id' } })
    const handle = headersOf(h.container)[0]!.querySelector<HTMLElement>(
      '.fit-table__resize-handle',
    )!
    pointer('pointerdown', 200, handle)
    pointer('pointermove', 220)
    await h.rerender()
    expect(h.emitted()['column-resize']).toHaveLength(1)
    h.unmount()
    pointer('pointermove', 300)
    expect(h.emitted()['column-resize']).toHaveLength(1)
  })
})

describe('FitTable 固定列与列宽调整边界', () => {
  it('固定列宽度解析：px 字符串、仅 minWidth、百分比/缺省回退 120px', () => {
    const cols: FitTableColumn[] = [
      { key: 'name', label: '姓名', fixed: 'left', width: '120px' },
      { key: 'age', label: '年龄', fixed: 'left', minWidth: 80 },
      { key: 'city', label: '城市', fixed: 'left', width: '30%' },
      { key: 'extra', label: '备注', fixed: 'left' },
      { key: 'action', label: '操作', fixed: 'right' },
    ]
    const h = mountVapor(FitTable, { props: { data, columns: cols, rowKey: 'id' } })
    const ths = headersOf(h.container)
    expect(ths[0]!.style.left).toBe('0px')
    expect(ths[1]!.style.left).toBe('120px')
    expect(ths[2]!.style.left).toBe('200px')
    expect(ths[3]!.style.left).toBe('320px')
    expect(ths[3]!.classList.contains('is-fixed-left-edge')).toBe(true)
    expect(ths[4]!.style.right).toBe('0px')
    h.unmount()
  })

  it('ResizeObserver 回调在卸载后触发不抛错；clientHeight 测量更新视口高度', async () => {
    const callbacks: (() => void)[] = []
    class FakeResizeObserver {
      constructor(callback: () => void) {
        callbacks.push(callback)
      }
      observe(): void {}
      disconnect(): void {}
      unobserve(): void {}
    }
    vi.stubGlobal('ResizeObserver', FakeResizeObserver)
    const manyRows: FitTableRow[] = Array.from({ length: 100 }, (_, index) => ({
      id: index + 1,
      name: `行 ${index + 1}`,
      age: index,
      city: 'x',
      action: 'y',
    }))
    const h = mountVapor(FitTable, {
      props: {
        data: manyRows,
        columns: fixedColumns,
        rowKey: 'id',
        virtual: true,
        height: 200,
        rowHeight: 40,
      },
    })
    const root = h.container.querySelector<HTMLElement>('.fit-table')!
    Object.defineProperty(root, 'clientHeight', { configurable: true, value: 160 })
    const callback = callbacks.at(-1)!
    callback()
    await h.rerender()
    // 视口 160 / 行高 40 → ceil(4) + overscan 5 = 9 行
    expect(rowsOf(h.container)).toHaveLength(9)
    callback()
    await h.rerender()
    expect(rowsOf(h.container)).toHaveLength(9)
    h.unmount()
    expect(() => callback()).not.toThrow()
  })

  it('无表头且无数据 / 首行单元格少于列数时测量安全返回', () => {
    const empty = mountVapor(FitTable, {
      props: { data: [], columns: fixedColumns, rowKey: 'id', showHeader: false },
    })
    expect(rowsOf(empty.container)).toHaveLength(0)
    empty.unmount()

    const sparse = mountVapor(FitTable, {
      props: {
        data,
        columns: fixedColumns,
        rowKey: 'id',
        showHeader: false,
        spanMethod: ({ columnIndex }: { columnIndex: number }) =>
          columnIndex === 0 ? [1, 1] : [0, 0],
      },
    })
    expect(cellsOf(rowsOf(sparse.container)[0]!)).toHaveLength(1)
    sparse.unmount()
  })

  it('非主键 pointerdown 不启动拖拽；无拖拽状态或列已移除时 pointermove 忽略', async () => {
    const resizeColumns: FitTableColumn[] = [
      { key: 'name', label: '姓名', width: 140, minWidth: 80, resizable: true },
      { key: 'age', label: '年龄', width: 100, resizable: true },
      { key: 'city', label: '城市', width: 160 },
    ]
    const h = mountVapor(FitTable, { props: { data, columns: resizeColumns, rowKey: 'id' } })
    const handle = headersOf(h.container)[0]!.querySelector<HTMLElement>(
      '.fit-table__resize-handle',
    )!
    handle.dispatchEvent(new MouseEvent('pointerdown', { clientX: 100, button: 2, bubbles: true }))
    await h.rerender()
    expect(h.container.querySelector('.fit-table.is-resizing')).toBeNull()
    pointer('pointermove', 200)
    await h.rerender()
    expect(h.emitted()['column-resize']).toBeUndefined()

    pointer('pointerdown', 100, handle)
    await h.setProps({ columns: [{ key: 'age', label: '年龄', width: 100 }] })
    pointer('pointermove', 200)
    await h.rerender()
    expect(h.emitted()['column-resize']).toBeUndefined()
    pointer('pointerup', 200)
    h.unmount()
  })
})
