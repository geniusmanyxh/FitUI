import { zhCNLocaleMessages, type FitFormLocaleMessages } from '../locale/messages'
import type { FitFormRule, FitFormRuleContext, FitFormRuleType } from './types'

const URL_PATTERN = /^[a-zA-Z][a-zA-Z\d+.-]*:\/\/\S+$/
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** 校验结果来源：内置规则 / 显式 rule.message / 自定义校验默认文案 / 自定义校验自定义文案。 */
export type FitRuleValidationSource =
  | 'builtin'
  | 'rule-message'
  | 'validator-default'
  | 'validator-custom'

/** 单条规则校验结果（含来源，供 FormItem 在语言切换时重算默认文案）。 */
export interface FitRuleValidationResult {
  /** 错误文案（通过为 null）。 */
  message: string | null
  /** 文案来源。 */
  source: FitRuleValidationSource
}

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

/**
 * 解析内置规则（required/type/min/max/len/pattern）的错误文案。
 * 返回 string 表示命中错误；null 表示内置规则通过（可继续执行 validator）；
 * undefined 表示非必填空值，跳过后续全部校验。
 */
export function resolveBuiltinRuleMessage(
  rule: FitFormRule,
  value: unknown,
  messages: FitFormLocaleMessages,
): string | null | undefined {
  if (isEmptyValue(value)) {
    if (rule.required) return rule.message ?? messages.required
    // 非 required 的空数组仍校验长度约束（min/len），避免数组整体规则在空数组上失效
    if (Array.isArray(value)) {
      if (rule.min !== undefined && 0 < rule.min)
        return rule.message ?? messages.minLength(rule.min)
      if (rule.len !== undefined && rule.len !== 0) return rule.message ?? messages.len(rule.len)
    }
    return undefined
  }
  if (rule.type && !isTypeValid(rule.type, value)) {
    return rule.message ?? messages.type[rule.type]
  }
  const length = lengthOf(value)
  if (rule.min !== undefined) {
    if (typeof value === 'number' && value < rule.min) {
      return rule.message ?? messages.minNumber(rule.min)
    }
    if (length !== undefined && length < rule.min) {
      return rule.message ?? messages.minLength(rule.min)
    }
  }
  if (rule.max !== undefined) {
    if (typeof value === 'number' && value > rule.max) {
      return rule.message ?? messages.maxNumber(rule.max)
    }
    if (length !== undefined && length > rule.max) {
      return rule.message ?? messages.maxLength(rule.max)
    }
  }
  if (rule.len !== undefined && length !== undefined && length !== rule.len) {
    return rule.message ?? messages.len(rule.len)
  }
  if (rule.pattern && !rule.pattern.test(String(value))) {
    return rule.message ?? messages.pattern
  }
  return null
}

interface ValidatorOutcome {
  message: string | null
  defaultMessage: boolean
}

/** validator 三形态归一：callback / 返回 boolean / 返回 Promise，先决者生效。 */
function runValidator(
  rule: FitFormRule,
  value: unknown,
  messages: FitFormLocaleMessages,
  context?: FitFormRuleContext,
): Promise<ValidatorOutcome> {
  return new Promise((resolve) => {
    let settled = false
    const callback = (error?: string | Error) => {
      if (settled) return
      settled = true
      if (error === undefined) {
        resolve({ message: null, defaultMessage: false })
      } else {
        resolve({
          message: error instanceof Error ? error.message : error,
          defaultMessage: false,
        })
      }
    }
    const fail = () => {
      if (settled) return
      if (rule.message !== undefined) {
        callback(rule.message)
      } else {
        settled = true
        resolve({ message: messages.validateFailed, defaultMessage: true })
      }
    }
    let result: void | boolean | Promise<void | boolean>
    try {
      if (context) {
        result = rule.validator!(rule, value, callback, context)
      } else {
        // 未提供上下文时保持三参数调用（向后兼容直接调用 validateRule 的既有行为）
        const legacyValidator = rule.validator as (
          rule: FitFormRule,
          value: unknown,
          callback: (error?: string | Error) => void,
        ) => void | boolean | Promise<void | boolean>
        result = legacyValidator(rule, value, callback)
      }
    } catch (error) {
      callback(error instanceof Error ? error : new Error(String(error)))
      return
    }
    try {
      if (typeof result === 'boolean') {
        if (result) callback(undefined)
        else fail()
        return
      }
      if (result && typeof (result as Promise<void | boolean>).then === 'function') {
        Promise.resolve(result).then(
          (ok) => {
            if (ok === false) fail()
            else callback(undefined)
          },
          (error: unknown) => callback(error instanceof Error ? error : new Error(String(error))),
        )
      }
    } catch (error) {
      callback(error instanceof Error ? error : new Error(String(error)))
    }
    // 返回 void：等待用户调用 callback
  })
}

/**
 * 校验单条规则并返回文案与来源（通过为 null）。
 * 非 required 且空值时跳过其余校验；number 的 min/max 为数值比较
 * （修复旧版按 String 长度比较的缺陷，见 C04 报告）。
 */
export async function validateRuleDetailed(
  rule: FitFormRule,
  value: unknown,
  messages: FitFormLocaleMessages = zhCNLocaleMessages.form,
  context?: FitFormRuleContext,
): Promise<FitRuleValidationResult> {
  const builtin = resolveBuiltinRuleMessage(rule, value, messages)
  if (builtin !== null) {
    if (builtin === undefined) return { message: null, source: 'builtin' }
    return {
      message: builtin,
      source: rule.message !== undefined ? 'rule-message' : 'builtin',
    }
  }
  if (rule.validator) {
    const outcome = await runValidator(rule, value, messages, context)
    if (outcome.message === null) return { message: null, source: 'builtin' }
    return {
      message: outcome.message,
      source: outcome.defaultMessage
        ? 'validator-default'
        : rule.message !== undefined
          ? 'rule-message'
          : 'validator-custom',
    }
  }
  return { message: null, source: 'builtin' }
}

/**
 * 校验单条规则，返回错误文案（通过为 null）。
 * messages 缺省为 zh-CN 字典；显式 rule.message 优先于语言字典。
 * context 可选：传入时作为 validator 第 4 参数 { model, prop }。
 */
export async function validateRule(
  rule: FitFormRule,
  value: unknown,
  messages: FitFormLocaleMessages = zhCNLocaleMessages.form,
  context?: FitFormRuleContext,
): Promise<string | null> {
  return (await validateRuleDetailed(rule, value, messages, context)).message
}
