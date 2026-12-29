/// <reference types="vite/client" />

const FORBIDDEN_SEGMENTS = new Set(['__proto__', 'constructor', 'prototype'])
const warnedPaths = new Set<string>()

/** 清空非法路径告警去重缓存（测试用）。 */
export function resetFormPathWarningCache(): void {
  warnedPaths.clear()
}

function warnInvalidPath(prop: string, reason: string): void {
  if (!import.meta.env.DEV || warnedPaths.has(prop)) return
  warnedPaths.add(prop)
  console.warn(`[FitForm] 非法字段路径 "${prop}"：${reason}，已忽略。`)
}

/**
 * 解析字段路径为路径段：支持点路径（user.address.city）与数组下标
 * （items.0.name / items[0].name / matrix[0][1].value）。
 * 禁止 __proto__ / constructor / prototype 路径段；非法路径返回 null 并开发期告警。
 */
export function parseFormPath(prop: string): string[] | null {
  if (!prop) return null
  const segments: string[] = []
  const length = prop.length
  let index = 0
  while (index < length) {
    const ch = prop[index]!
    if (ch === '.') {
      warnInvalidPath(prop, '路径格式不正确')
      return null
    }
    if (ch === '[') {
      const close = prop.indexOf(']', index + 1)
      if (close < 0) {
        warnInvalidPath(prop, '路径格式不正确')
        return null
      }
      const content = prop.slice(index + 1, close)
      if (!/^\d+$/.test(content)) {
        warnInvalidPath(prop, '路径格式不正确')
        return null
      }
      segments.push(content)
      index = close + 1
      if (index < length) {
        const next = prop[index]!
        if (next === '.') {
          index++
          if (index >= length) {
            warnInvalidPath(prop, '路径格式不正确')
            return null
          }
        } else if (next !== '[') {
          warnInvalidPath(prop, '路径格式不正确')
          return null
        }
      }
      continue
    }
    let end = index
    while (end < length && prop[end] !== '.' && prop[end] !== '[' && prop[end] !== ']') end++
    const segment = prop.slice(index, end)
    if (!segment) {
      warnInvalidPath(prop, '路径格式不正确')
      return null
    }
    segments.push(segment)
    index = end
    if (index < length) {
      const next = prop[index]!
      if (next === '.') {
        index++
        if (index >= length) {
          warnInvalidPath(prop, '路径格式不正确')
          return null
        }
      } else if (next !== '[') {
        warnInvalidPath(prop, '路径格式不正确')
        return null
      }
    }
  }
  if (segments.length === 0) return null
  for (const segment of segments) {
    if (FORBIDDEN_SEGMENTS.has(segment)) {
      warnInvalidPath(prop, '禁止访问原型相关路径段（__proto__/constructor/prototype）')
      return null
    }
  }
  return segments
}

/** 规范点分路径（items[0].name → items.0.name）；非法路径返回 null。 */
export function canonicalFormPath(prop: string): string | null {
  const segments = parseFormPath(prop)
  return segments ? segments.join('.') : null
}

/** 按已解析路径段读取 model 值；仅读取自有属性，非法路径返回 undefined（不读）。 */
export function getFormPathSegments(
  model: Record<string, unknown> | undefined,
  segments: string[] | null,
): unknown {
  if (!model || !segments) return undefined
  let current: unknown = model
  for (const segment of segments) {
    if (current === null || typeof current !== 'object') return undefined
    if (!Object.prototype.hasOwnProperty.call(current, segment)) return undefined
    current = (current as Record<string, unknown>)[segment]
  }
  return current
}

/** 按路径读取 model 值；仅读取自有属性，非法路径返回 undefined（不读）。 */
export function getFormPath(model: Record<string, unknown> | undefined, prop: string): unknown {
  if (!model || !prop) return undefined
  return getFormPathSegments(model, parseFormPath(prop))
}

/**
 * 按路径写入 model 值；缺失中间对象/数组自动创建。
 * 非法路径返回 false（不写）；不可写对象安全返回 false。
 */
export function setFormPath(
  model: Record<string, unknown> | undefined,
  prop: string,
  value: unknown,
): boolean {
  if (!model || !prop) return false
  const segments = parseFormPath(prop)
  if (!segments) return false
  try {
    let current = model
    for (let index = 0; index < segments.length - 1; index++) {
      const segment = segments[index]!
      const nextSegment = segments[index + 1]!
      const existing = Object.prototype.hasOwnProperty.call(current, segment)
        ? current[segment]
        : undefined
      if (existing === null || typeof existing !== 'object') {
        const container: Record<string, unknown> | unknown[] = /^\d+$/.test(nextSegment) ? [] : {}
        current[segment] = container
        current = container as Record<string, unknown>
      } else {
        current = existing as Record<string, unknown>
      }
    }
    const last = segments[segments.length - 1]!
    current[last] = value
    return true
  } catch {
    return false
  }
}
