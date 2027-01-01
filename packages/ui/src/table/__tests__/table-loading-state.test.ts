import { describe, expect, it } from 'vitest'
import type { Block } from 'vue'
import { mountVapor } from '../../../../../internal/testing/src/mount'
import FitTable from '../table.vue'
import type { FitTableColumn, FitTableRow } from '../types'

// N01 表格加载状态契约（方案第五章 / 任务卡 acceptance 1-2）：
// loading × 数据 四态矩阵与六条必测行为。TDD 先红后绿：
// 实现前运行应因「加载期间仍渲染空态行与空态插槽（含重置按钮）」而失败。
// 慢请求 ≥3s 的真实时间维度由 e2e（Playwright Clock）覆盖，本文件覆盖布尔契约。

const columns: FitTableColumn[] = [
  { key: 'name', label: '姓名', width: 120 },
  { key: 'age', label: '年龄', width: 80 },
]
const selectionColumns: FitTableColumn[] = [{ key: 'sel', type: 'selection' }, ...columns]
const data: FitTableRow[] = [
  { id: 1, name: '张三', age: 25 },
  { id: 2, name: '李四', age: 30 },
]
const EMPTY_TEXT = '没有符合条件的记录'

function coverOf(container: HTMLElement): HTMLElement | null {
  return container.querySelector<HTMLElement>('.fit-loading--cover')
}
function emptyRowOf(container: HTMLElement): HTMLElement | null {
  return container.querySelector<HTMLElement>('.fit-table__empty')
}
function busyContainerOf(container: HTMLElement): HTMLElement | null {
  return container.querySelector<HTMLElement>('.fit-loading-container')
}
function rowsOf(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>('.fit-table__row'))
}
function resetButtonOf(container: HTMLElement): HTMLElement | null {
  return container.querySelector<HTMLElement>('button[data-testid="n01-empty-reset"]')
}

/** 构造含重置按钮的空态插槽内容（元素节点即合法 Block），对齐业务「空态 + 重置」形态。 */
function resetSlot(): Block {
  const node = document.createElement('div')
  node.textContent = EMPTY_TEXT
  const button = document.createElement('button')
  button.type = 'button'
  button.textContent = '重置筛选'
  button.setAttribute('data-testid', 'n01-empty-reset')
  node.appendChild(button)
  return node as unknown as Block
}

describe('FitTable 加载状态契约（N01 四态矩阵）', () => {
  it('契约① loading=true + 空 data：仅显示加载状态，无空态行/文案/插槽内容', () => {
    const h = mountVapor(FitTable, {
      props: { data: [], columns, rowKey: 'id', loading: true, emptyText: EMPTY_TEXT },
      slots: { empty: resetSlot },
    })
    expect(coverOf(h.container)).not.toBeNull()
    // 慢请求期间不存在空状态文案（自定义 emptyText 与默认字典均不可见）
    expect(emptyRowOf(h.container)).toBeNull()
    expect(h.container.textContent).not.toContain(EMPTY_TEXT)
    expect(h.container.textContent).not.toContain('暂无数据')
    // 空态插槽（含重置按钮）整体不进 DOM，从而不进入 Tab 序列
    expect(resetButtonOf(h.container)).toBeNull()
    h.unmount()
  })

  it('契约② loading=true + 非空 data：显示刷新状态，保留行内容与选中状态', () => {
    const h = mountVapor(FitTable, {
      props: { data, columns: selectionColumns, rowKey: 'id', loading: true, selectedRowKeys: [1] },
    })
    expect(coverOf(h.container)).not.toBeNull()
    expect(rowsOf(h.container)).toHaveLength(2)
    expect(rowsOf(h.container)[0]!.textContent).toContain('张三')
    expect(rowsOf(h.container)[0]!.querySelector('.fit-checkbox.is-checked')).not.toBeNull()
    expect(emptyRowOf(h.container)).toBeNull()
    h.unmount()
  })

  it('契约③ loading=false + 空 data：显示默认空态（FitEmpty + 字典文案）', () => {
    const h = mountVapor(FitTable, {
      props: { data: [], columns, rowKey: 'id', emptyText: EMPTY_TEXT },
    })
    expect(coverOf(h.container)).toBeNull()
    const empty = emptyRowOf(h.container)
    expect(empty).not.toBeNull()
    expect(empty?.querySelector('.fit-empty')).not.toBeNull()
    expect(empty?.textContent).toContain(EMPTY_TEXT)
    h.unmount()
  })

  it('契约③ 变体 loading=false + 空 data：empty 插槽完全自定义（含重置按钮）', () => {
    const h = mountVapor(FitTable, {
      props: { data: [], columns, rowKey: 'id', emptyText: EMPTY_TEXT },
      slots: { empty: resetSlot },
    })
    const empty = emptyRowOf(h.container)
    expect(empty).not.toBeNull()
    expect(empty?.querySelector('.fit-empty')).toBeNull()
    expect(resetButtonOf(h.container)).not.toBeNull()
    h.unmount()
  })

  it('契约④ loading=false + 非空 data：正常渲染数据行', () => {
    const h = mountVapor(FitTable, { props: { data, columns, rowKey: 'id' } })
    expect(coverOf(h.container)).toBeNull()
    expect(rowsOf(h.container)).toHaveLength(2)
    expect(rowsOf(h.container)[0]!.textContent).toContain('张三')
    h.unmount()
  })
})

describe('FitTable 加载状态迁移（N01 必测行为）', () => {
  it('首屏加载（空数据）结束后：零条记录恢复显示 empty 插槽', async () => {
    const h = mountVapor(FitTable, {
      props: { data: [], columns, rowKey: 'id', loading: true, emptyText: EMPTY_TEXT },
      slots: { empty: resetSlot },
    })
    expect(coverOf(h.container)).not.toBeNull()
    expect(emptyRowOf(h.container)).toBeNull()
    await h.setProps({ loading: false })
    const empty = emptyRowOf(h.container)
    expect(empty).not.toBeNull()
    expect(empty?.textContent).toContain(EMPTY_TEXT)
    expect(resetButtonOf(h.container)).not.toBeNull()
    h.unmount()
  })

  it('空态展示中重新发起请求：空态（含重置按钮）退场，回到仅加载状态', async () => {
    const h = mountVapor(FitTable, {
      props: { data: [], columns, rowKey: 'id', emptyText: EMPTY_TEXT },
      slots: { empty: resetSlot },
    })
    expect(resetButtonOf(h.container)).not.toBeNull()
    await h.setProps({ loading: true })
    expect(coverOf(h.container)).not.toBeNull()
    expect(emptyRowOf(h.container)).toBeNull()
    expect(resetButtonOf(h.container)).toBeNull()
    h.unmount()
  })

  it('已有数据刷新期间保持行内容与选中状态；同主键刷新不发 selection-change', async () => {
    const h = mountVapor(FitTable, {
      props: { data, columns: selectionColumns, rowKey: 'id', selectedRowKeys: [1] },
    })
    expect(rowsOf(h.container)[0]!.querySelector('.fit-checkbox.is-checked')).not.toBeNull()

    await h.setProps({ loading: true })
    expect(coverOf(h.container)).not.toBeNull()
    expect(rowsOf(h.container)).toHaveLength(2)
    expect(rowsOf(h.container)[0]!.textContent).toContain('张三')
    expect(rowsOf(h.container)[0]!.querySelector('.fit-checkbox.is-checked')).not.toBeNull()

    // 同主键替换行引用（数据刷新契约）：选中静默保持，不发 selection-change
    const refreshed = data.map((row) => ({ ...row, name: `${String(row.name)}*` }))
    await h.setProps({ data: refreshed })
    expect(rowsOf(h.container)[0]!.textContent).toContain('张三*')
    expect(rowsOf(h.container)[0]!.querySelector('.fit-checkbox.is-checked')).not.toBeNull()
    expect(h.emitted()['selection-change']).toBeUndefined()

    await h.setProps({ loading: false })
    expect(coverOf(h.container)).toBeNull()
    expect(rowsOf(h.container)[0]!.querySelector('.fit-checkbox.is-checked')).not.toBeNull()
    expect(h.emitted()['selection-change']).toBeUndefined()
    h.unmount()
  })

  it('loading 反复切换不产生任何事件（重复事件防护）', async () => {
    const h = mountVapor(FitTable, {
      props: { data, columns: selectionColumns, rowKey: 'id', selectedRowKeys: [1] },
    })
    await h.setProps({ loading: true })
    await h.setProps({ loading: false })
    await h.setProps({ loading: true })
    await h.setProps({ loading: false })
    expect(h.emitted()).toEqual({})
    h.unmount()
  })

  it('aria-busy 语义保留：加载态标注、非加载态移除（空数据场景）', async () => {
    const h = mountVapor(FitTable, { props: { data: [], columns, rowKey: 'id', loading: true } })
    expect(busyContainerOf(h.container)?.getAttribute('aria-busy')).toBe('true')
    await h.setProps({ loading: false })
    expect(busyContainerOf(h.container)?.hasAttribute('aria-busy')).toBe(false)
    h.unmount()
  })

  it('加载占位行：loading + 空数据时渲染无内容占位行承载加载指示器高度', () => {
    const h = mountVapor(FitTable, {
      props: { data: [], columns, rowKey: 'id', loading: true, emptyText: EMPTY_TEXT },
    })
    const row = h.container.querySelector('.fit-table__loading-row')
    expect(row).not.toBeNull()
    // 占位行对辅助技术不可见，且不含任何空态文案
    expect(row?.getAttribute('aria-hidden')).toBe('true')
    expect(row?.textContent).toBe('')
    const cell = row?.querySelector('.fit-table__loading-cell')
    expect(cell).not.toBeNull()
    expect(cell?.getAttribute('colspan')).toBe('2')
    h.unmount()
  })

  it('加载占位行：loading + 非空数据时不渲染占位行', () => {
    const h = mountVapor(FitTable, { props: { data, columns, rowKey: 'id', loading: true } })
    expect(h.container.querySelector('.fit-table__loading-row')).toBeNull()
    h.unmount()
  })

  it('加载占位行：加载结束后零条数据移除占位行并恢复空态', async () => {
    const h = mountVapor(FitTable, { props: { data: [], columns, rowKey: 'id', loading: true } })
    expect(h.container.querySelector('.fit-table__loading-row')).not.toBeNull()
    await h.setProps({ loading: false })
    expect(h.container.querySelector('.fit-table__loading-row')).toBeNull()
    expect(emptyRowOf(h.container)).not.toBeNull()
    h.unmount()
  })
})
