import type { FitFormRule, FitFormRuleType } from './types'

/** 内置类型的默认中文错误文案。 */
const TYPE_MESSAGES: Record<FitFormRuleType, string> = {
  string: '应为字符串',
  number: '应为数字',
  boolean: '应为布尔值',
  integer: '应为整数',
  float: '应为小数',
  array: '应为数组',
  object: '应为对象',
  date: '应为日期',
  url: '应为合法链接',
  email: '应为合法邮箱',
  regexp: '应为正则表达式',
  method: '应为函数',
}

const URL_PATTERN = /^[a-zA-Z][a-zA-Z\d+.-]*:\/\/\S+$/
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** 必填语义的空值：undefined/null/空串/空数组（0 与 false 属于已填）。 */
function isEmptyValue(value: unknown): boolean {
  return (
    value === undefined ||
    value === null ||
    value === '' ||
    (Array.isArray(value) && value.length === 0)
  )
}

function isTypeValid(type: FitFormRuleType, value: unknown): boolean {
  switch (type) {
    case 'string':
      return typeof value === 'string'
    case 'number':
      return typeof value === 'number' && !Number.isNaN(value)
    case 'boolean':
      return typeof value === 'boolean'
    case 'integer':
      return Number.isInteger(value)
    case 'float':
      return typeof value === 'number' && !Number.isNaN(value) && !Number.isInteger(value)
    case 'array':
      return Array.isArray(value)
    case 'object':
      return typeof value === 'object' && value !== null && !Array.isArray(value)
    case 'date':
      return value instanceof Date
    case 'url':
      return typeof value === 'string' && URL_PATTERN.test(value)
    case 'email':
      return typeof value === 'string' && EMAIL_PATTERN.test(value)
    case 'regexp':
      return value instanceof RegExp
    case 'method':
      return typeof value === 'function'
  }
}

/** string/array 的长度；其他类型无长度语义。 */
function lengthOf(value: unknown): number | undefined {
  if (typeof value === 'string' || Array.isArray(value)) return value.length
  return undefined
}

/** validator 三形态归一：callback / 返回 boolean / 返回 Promise，先决者生效。 */
function runValidator(rule: FitFormRule, value: unknown): Promise<string | null> {
  return new Promise((resolve) => {
    let settled = false
    const callback = (error?: string | Error) => {
      if (settled) return
      settled = true
      resolve(error === undefined ? null : error instanceof Error ? error.message : error)
    }
    let result: void | boolean | Promise<void | boolean>
    try {
      result = rule.validator!(rule, value, callback)
    } catch (error) {
      callback(error instanceof Error ? error : new Error(String(error)))
      return
    }
    if (typeof result === 'boolean') {
      callback(result ? undefined : (rule.message ?? '校验未通过'))
      return
    }
    if (result && typeof (result as Promise<void | boolean>).then === 'function') {
      ;(result as Promise<void | boolean>).then(
        (ok) => callback(ok === false ? (rule.message ?? '校验未通过') : undefined),
        (error: unknown) => callback(error instanceof Error ? error : new Error(String(error))),
      )
    }
    // 返回 void：等待用户调用 callback
  })
}

/**
 * 校验单条规则，返回错误文案（通过为 null）。
 * 非 required 且空值时跳过其余校验；number 的 min/max 为数值比较
 * （修复旧版按 String 长度比较的缺陷，见 C04 报告）。
 */
export async function validateRule(rule: FitFormRule, value: unknown): Promise<string | null> {
  if (isEmptyValue(value)) {
    return rule.required ? (rule.message ?? '此字段为必填项') : null
  }
  if (rule.type && !isTypeValid(rule.type, value)) {
    return rule.message ?? TYPE_MESSAGES[rule.type]
  }
  const length = lengthOf(value)
  if (rule.min !== undefined) {
    if (typeof value === 'number' && value < rule.min) {
      return rule.message ?? `不能小于 ${rule.min}`
    }
    if (length !== undefined && length < rule.min) {
      return rule.message ?? `长度不能少于 ${rule.min}`
    }
  }
  if (rule.max !== undefined) {
    if (typeof value === 'number' && value > rule.max) {
      return rule.message ?? `不能大于 ${rule.max}`
    }
    if (length !== undefined && length > rule.max) {
      return rule.message ?? `长度不能超过 ${rule.max}`
    }
  }
  if (rule.len !== undefined && length !== undefined && length !== rule.len) {
    return rule.message ?? `长度应为 ${rule.len}`
  }
  if (rule.pattern && !rule.pattern.test(String(value))) {
    return rule.message ?? '格式不正确'
  }
  if (rule.validator) {
    return runValidator(rule, value)
  }
  return null
}
