// 确定性数据：与 v2 scenarios/data.ts 完全同公式（列 key / 行值逐项一致，保证负载可比）。
export function makeColumns(count, sortableKey) {
  return Array.from({ length: count }, (_, j) => ({
    key: `c${j}`,
    label: `列 ${j + 1}`,
    width: 90,
    sortable: `c${j}` === sortableKey,
  }))
}

export function makeRows(rowCount, colCount) {
  return Array.from({ length: rowCount }, (_, i) => {
    const row = { id: i + 1 }
    for (let j = 0; j < colCount; j++) row[`c${j}`] = (i * 31 + j * 17) % 1000
    return row
  })
}
