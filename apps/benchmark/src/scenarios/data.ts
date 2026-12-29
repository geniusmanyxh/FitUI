// 基准共享数据：确定性伪随机，保证负载稳定可复现（C09 Table + Q03 AI 场景 + E03 专项场景）。
import type { FitAiMessage } from '../../../../packages/ai/src/types'
import type { FitSelectOption } from '../../../../packages/ui/src/select/types'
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

/** Select 大列表场景：确定性选项（label 含递增编号，便于筛选与键盘导航断言）。 */
export function makeSelectOptions(count: number): FitSelectOption[] {
  return Array.from({ length: count }, (_, i) => ({
    value: i + 1,
    label: `选项 ${i + 1}`,
  }))
}

/**
 * AI Markdown 场景：长文本 + 代码块 + 表格混合文档（确定性）。
 * 代码块语言使用 text（非高亮语言），避免 shiki 异步 chunk 加载污染流式计时口径；
 * 语法高亮异步加载与体积另见 Q03 OBS-03 / size-audit。
 */
export function makeMarkdownDocument(): string {
  const paragraphs = Array.from(
    { length: 24 },
    (_, i) =>
      `第 ${i + 1} 段：FitUI 2.0 性能基准长文本流式输出验证，包含确定性中文内容与数字 ${String(
        (i * 97) % 1000,
      ).padStart(3, '0')}，用于覆盖段落解析、增量渲染与 DOM 更新路径。`,
  )
  const codeLines = Array.from(
    { length: 40 },
    (_, i) => `const line${i + 1} = ${i + 1} // 代码块第 ${i + 1} 行`,
  )
  const tableRows = Array.from(
    { length: 24 },
    (_, i) => `| 行 ${i + 1} | ${(i * 13) % 100} | ${(i * 29) % 100} | 值 ${i + 1} |`,
  )
  return [
    '# FitUI 性能基准文档',
    '',
    ...paragraphs.flatMap((paragraph) => [paragraph, '']),
    '## 代码块',
    '',
    '```text',
    ...codeLines,
    '```',
    '',
    '## 数据表格',
    '',
    '| 列 A | 列 B | 列 C | 列 D |',
    '| --- | --- | --- | --- |',
    ...tableRows,
    '',
    '结束标记：流式输出完成。',
  ].join('\n')
}
