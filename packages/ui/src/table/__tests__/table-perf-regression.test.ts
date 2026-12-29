import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import FitTable from '../table.vue'
import type { FitTableColumn, FitTableRow } from '../types'

// C16 性能回归守卫：默认路径（无固定列/可调整列/虚拟滚动）不得在挂载时测量列宽或建立观察器，
// 避免 getBoundingClientRect 强制布局与 measuredWidths → fixedInfo 二次渲染。

const data: FitTableRow[] = [
  { id: 1, name: '张三', age: 25, city: '北京' },
  { id: 2, name: '李四', age: 30, city: '上海' },
  { id: 3, name: '王五', age: 28, city: '广州' },
]

const plainColumns: FitTableColumn[] = [
  { key: 'name', label: '姓名', width: 120 },
  { key: 'age', label: '年龄', width: 80 },
  { key: 'city', label: '城市', width: 100 },
]

const fixedColumns: FitTableColumn[] = [
  { key: 'name', label: '姓名', fixed: 'left', width: 120 },
  { key: 'age', label: '年龄', width: 80 },
  { key: 'city', label: '城市', fixed: 'right', width: 100 },
]

const resizableColumns: FitTableColumn[] = [
  { key: 'name', label: '姓名', width: 120, resizable: true },
  { key: 'age', label: '年龄', width: 80 },
  { key: 'city', label: '城市', width: 100 },
]

interface ObserverRecord {
  observed: Element[]
  disconnected: number
}

function stubResizeObserver(): ObserverRecord[] {
  const records: ObserverRecord[] = []
  class FakeResizeObserver {
    private record: ObserverRecord = { observed: [], disconnected: 0 }
    constructor() {
      records.push(this.record)
    }
    observe(target: Element): void {
      this.record.observed.push(target)
    }
    unobserve(): void {}
    disconnect(): void {
      this.record.disconnected += 1
    }
  }
  vi.stubGlobal('ResizeObserver', FakeResizeObserver)
  return records
}

function stubRectWidth(width: number) {
  return vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
    () =>
      ({
        width,
        height: 40,
        top: 0,
        left: 0,
        right: width,
        bottom: 40,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      }) as DOMRect,
  )
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('FitTable 默认路径不触发列宽测量与观察器', () => {
  it('无固定列/可调整列且未启用虚拟滚动：挂载不读取列宽、不创建 ResizeObserver', () => {
    const records = stubResizeObserver()
    const rect = stubRectWidth(120)
    const h = mountVapor(FitTable, { props: { data, columns: plainColumns, rowKey: 'id' } })
    expect(rect).not.toHaveBeenCalled()
    expect(records).toHaveLength(0)
    expect(h.container.querySelectorAll('.fit-table__row')).toHaveLength(3)
    h.unmount()
  })

  it('存在固定列时仍测量列宽并观察表头单元格（按需启用不破坏固定列）', () => {
    const records = stubResizeObserver()
    const rect = stubRectWidth(100)
    const h = mountVapor(FitTable, { props: { data, columns: fixedColumns, rowKey: 'id' } })
    expect(rect).toHaveBeenCalled()
    expect(records.length).toBeGreaterThan(0)
    const observed = records.at(-1)!.observed
    expect(observed.some((el) => el.tagName === 'TH')).toBe(true)
    const ths = Array.from(h.container.querySelectorAll<HTMLElement>('thead th'))
    expect(ths[0]!.style.left).toBe('0px')
    expect(ths[2]!.style.right).toBe('0px')
    h.unmount()
  })

  it('存在可调整列时启用列宽测量与观察器', () => {
    const records = stubResizeObserver()
    const rect = stubRectWidth(120)
    const h = mountVapor(FitTable, { props: { data, columns: resizableColumns, rowKey: 'id' } })
    expect(rect).toHaveBeenCalled()
    expect(records.length).toBeGreaterThan(0)
    h.unmount()
  })

  it('启用虚拟滚动时观察根容器测量视口高度', () => {
    const records = stubResizeObserver()
    const h = mountVapor(FitTable, {
      props: { data, columns: plainColumns, rowKey: 'id', virtual: true, height: 200 },
    })
    expect(records.length).toBeGreaterThan(0)
    const observed = records.at(-1)!.observed
    expect(observed.some((el) => el.classList.contains('fit-table'))).toBe(true)
    h.unmount()
  })
})
