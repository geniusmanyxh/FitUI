// 基准共享数据：确定性伪随机，保证负载稳定可复现（C09 Table + Q03 AI 场景）。
import type { FitAiMessage } from '../../../../packages/ai/src/types'
import type { FitTableColumn, FitTableRow } from '../../../../packages/ui/src/table/types'

export function makeColumns(count: number, sortableKey?: string): FitTableColumn[] {
  return Array.from({ length: count }, (_, j) => ({
    key: `c${j}`,
    label: `列 ${j + 1}`,
    width: 90,
    sortable: `c${j}` === sortableKey,
  }))
}

export function makeRows(rowCount: number, colCount: number): FitTableRow[] {
  return Array.from({ length: rowCount }, (_, i) => {
    const row: FitTableRow = { id: i + 1 }
    for (let j = 0; j < colCount; j++) row[`c${j}`] = (i * 31 + j * 17) % 1000
    return row
  })
}

/** BubbleList 场景：确定性消息列表（user/assistant 交替，内容长度稳定）。 */
export function makeMessages(count: number): FitAiMessage[] {
  return Array.from({ length: count }, (_, i): FitAiMessage => ({
    id: `m${i + 1}`,
    role: i % 2 === 0 ? 'user' : 'assistant',
    content: `第 ${i + 1} 条消息：确定性基准内容 ${String((i * 37) % 1000).padStart(3, '0')}`,
    status: 'completed',
  }))
}

/**
 * Streaming 场景：等价确定性增量片段（替代 D04 ai-mock 的 interval 计时器驱动，
 * 4ms 钳制会污染计时口径；每次增量后 await nextTick 视为一次渲染提交）。
 */
export function makeStreamChunks(count: number): string[] {
  return Array.from({ length: count }, (_, i) => `片段${i + 1} `)
}
