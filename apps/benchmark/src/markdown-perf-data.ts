// A07 Markdown 性能测量数据集（确定性生成）：纯文本、长代码块、表格、混合 Markdown。
// 代码块使用 text 语言，避免 shiki 异步 chunk 加载污染解析/渲染计时（高亮单独以单元测试与资源指标度量）。

export interface MarkdownPerfDataset {
  id: string
  label: string
  content: string
}

function makePlain(): string {
  return Array.from(
    { length: 200 },
    (_, i) =>
      `第 ${i + 1} 段纯文本：FitUI 2.0 Markdown 解析与渲染基准验证，包含确定性中文内容与数字 ${String(
        (i * 97) % 1000,
      ).padStart(3, '0')}，用于覆盖纯文本段落的块级解析与 DOM 更新路径。`,
  ).join('\n\n')
}

function makeLongCode(): string {
  const lines = Array.from(
    { length: 800 },
    (_, i) => `const line${i + 1} = ${i + 1} // 长代码块第 ${i + 1} 行：确定性基准内容`,
  )
  return ['# 长代码块基准', '', '```text', ...lines, '```', '', '代码块结束标记。'].join('\n')
}

function makeTable(): string {
  const rows = Array.from(
    { length: 400 },
    (_, i) => `| 行 ${i + 1} | ${(i * 13) % 100} | ${(i * 29) % 100} | 值 ${i + 1} |`,
  )
  return [
    '# 表格基准',
    '',
    '| 列 A | 列 B | 列 C | 列 D |',
    '| --- | --- | --- | --- |',
    ...rows,
    '',
    '表格结束标记。',
  ].join('\n')
}

function makeMixed(): string {
  const paragraphs = Array.from(
    { length: 96 },
    (_, i) =>
      `第 ${i + 1} 段：FitUI 2.0 性能基准混合文档流式输出验证，包含确定性中文内容与数字 ${String(
        (i * 97) % 1000,
      ).padStart(3, '0')}，用于覆盖段落解析、增量渲染与 DOM 更新路径。`,
  )
  const codeLines = Array.from(
    { length: 120 },
    (_, i) => `const line${i + 1} = ${i + 1} // 代码块第 ${i + 1} 行`,
  )
  const tableRows = Array.from(
    { length: 160 },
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

export const MARKDOWN_PERF_DATASETS: MarkdownPerfDataset[] = [
  { id: 'plain', label: '纯文本（200 段）', content: makePlain() },
  { id: 'code', label: '长代码块（800 行 text）', content: makeLongCode() },
  { id: 'table', label: '表格（400 行 × 4 列）', content: makeTable() },
  { id: 'mixed', label: '混合 Markdown（96 段 + 120 行代码 + 160 行表格）', content: makeMixed() },
]

export function datasetById(id: string): MarkdownPerfDataset {
  const found = MARKDOWN_PERF_DATASETS.find((dataset) => dataset.id === id)
  if (!found) throw new Error(`未知 Markdown 性能数据集：${id}`)
  return found
}
