/// <reference types="vite/client" />
import type { FitTableRow } from './types'

/**
 * 稳定行键解析（计划 Table 专项）：显式 rowKey 取行字段值；
 * 缺省回退对象身份键（模块级 WeakMap），禁索引兜底隐式行为。
 * 顶部三斜线引用补充 vite/client 类型（同 icon/registry.ts），
 * import.meta.env.DEV 必须保持精确成员表达式以获得构建期替换。
 */
const identityKeys = new WeakMap<object, symbol>()

/** 行键类型：主键字段值或身份 symbol。 */
export type FitTableRowKey = string | number | symbol

/** 创建每实例的行键解析器：缺省 rowKey 时开发期告警一次（生产静默）。 */
export function createRowKeyResolver(
  getRowKey: () => string | undefined,
): (row: FitTableRow) => FitTableRowKey {
  let warned = false
  return (row) => {
    const rowKey = getRowKey()
    if (rowKey !== undefined) return row[rowKey] as string | number
    if (import.meta.env.DEV && !warned) {
      warned = true
      console.warn(
        '[FitTable] 未设置 row-key，回退为对象身份键（WeakMap）；建议提供稳定主键字段以保证跨数据更新的选中/当前行语义。',
      )
    }
    let key = identityKeys.get(row)
    if (!key) {
      key = Symbol('fit-table-row')
      identityKeys.set(row, key)
    }
    return key
  }
}
