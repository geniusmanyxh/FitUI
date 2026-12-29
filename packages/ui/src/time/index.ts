/**
 * FitUI 共享时间工具（纯函数，本地时间值约定）。
 *
 * 约定：时间字符串一律为 `HH:mm:ss` 本地时间值（24 小时制）；解析、格式化、比较、
 * 步长对齐与范围判定均基于时分秒分量或纯整数秒运算，**不经过 UTC 转换**，
 * 避免时区导致时间偏移。供 FitTimePicker 复用。
 */

/** 本地时间分量（时 0-23，分 0-59，秒 0-59）。 */
export interface FitTimeParts {
  /** 时（0-23）。 */
  hour: number
  /** 分（0-59）。 */
  minute: number
  /** 秒（0-59）。 */
  second: number
}

/** 步长拆分后的时/分/秒列步进单位。 */
export interface FitTimeStepUnits {
  /** 小时列步进（恒为 1）。 */
  hourStep: number
  /** 分钟列步进（1-60）。 */
  minuteStep: number
  /** 秒列步进（1-60）。 */
  secondStep: number
}

/** 时/分/秒三列可选值列表。 */
export interface FitTimeOptions {
  /** 小时列可选值（0-23）。 */
  hours: number[]
  /** 分钟列可选值（0-59）。 */
  minutes: number[]
  /** 秒列可选值（0-59）。 */
  seconds: number[]
}

/** 时间值约束（步长与闭区间边界）。 */
export interface FitTimeConstraints {
  /** 步长（秒）；非法值按 1 处理。 */
  step?: number
  /** 最小可选时间（HH:mm:ss，含边界；非法值忽略）。 */
  min?: string | null
  /** 最大可选时间（HH:mm:ss，含边界；非法值忽略）。 */
  max?: string | null
}

const TIME_PATTERN = /^(\d{2}):(\d{2}):(\d{2})$/
const SECONDS_PER_DAY = 24 * 60 * 60

/** 合法步长集合：小于 60 时须整除 60，大于等于 60 时须为 60 的倍数且整除 3600。 */
const VALID_TIME_STEPS = new Set([
  1, 2, 3, 4, 5, 6, 10, 12, 15, 20, 30, 60, 120, 180, 300, 600, 900, 1200, 1800, 3600,
])

/** 严格解析 HH:mm:ss 为本地时间分量；格式或范围非法返回 null。 */
export function parseTime(value: string): FitTimeParts | null {
  const match = TIME_PATTERN.exec(value)
  if (!match) return null
  const hour = Number(match[1])
  const minute = Number(match[2])
  const second = Number(match[3])
  if (hour > 23 || minute > 59 || second > 59) return null
  return { hour, minute, second }
}

/** 校验字符串是否为合法 HH:mm:ss 本地时间。 */
export function isValidTime(value: string): boolean {
  return parseTime(value) !== null
}

/** 将时间分量格式化为 HH:mm:ss（时/分/秒补零；非法分量返回空串）。 */
export function formatTime(parts: FitTimeParts): string {
  const { hour, minute, second } = parts
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) return ''
  if (!Number.isInteger(minute) || minute < 0 || minute > 59) return ''
  if (!Number.isInteger(second) || second < 0 || second > 59) return ''
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')}`
}

/** 按本地时分秒分量格式化 Date 对象（禁止 UTC 转换导致时间偏移）；非法 Date 返回空串。 */
export function formatLocalTime(date: Date): string {
  return formatTime({ hour: date.getHours(), minute: date.getMinutes(), second: date.getSeconds() })
}

/**
 * 比较两个时间字符串：a 早于 b 返回负数，相等返回 0，a 晚于 b 返回正数。
 * 合法 HH:mm:ss 的字典序等价于时间先后；非法输入同样按字典序稳定比较。
 */
export function compareTime(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0
}

/** 将合法 HH:mm:ss 换算为当日秒数（0-86399）；非法输入返回 null。 */
export function timeToSeconds(value: string): number | null {
  const parts = parseTime(value)
  if (!parts) return null
  return parts.hour * 3600 + parts.minute * 60 + parts.second
}

/** 将当日秒数（0-86399 的整数）换算为 HH:mm:ss；越界或非整数返回 null。 */
export function secondsToTime(totalSeconds: number): string | null {
  if (!Number.isInteger(totalSeconds) || totalSeconds < 0 || totalSeconds >= SECONDS_PER_DAY) {
    return null
  }
  const hour = Math.floor(totalSeconds / 3600)
  const minute = Math.floor((totalSeconds % 3600) / 60)
  const second = totalSeconds % 60
  return formatTime({ hour, minute, second })
}

/** 归一化步长（秒）：合法值原样返回，非法值（非正整数、不在合法集合）回退为 1。 */
export function normalizeTimeStep(step: unknown): number {
  return typeof step === 'number' && VALID_TIME_STEPS.has(step) ? step : 1
}

/** 将步长（秒）拆分为时/分/秒三列步进单位。 */
export function getTimeStepUnits(step?: number): FitTimeStepUnits {
  const normalized = normalizeTimeStep(step)
  if (normalized >= 60) {
    return { hourStep: 1, minuteStep: normalized / 60, secondStep: 60 }
  }
  return { hourStep: 1, minuteStep: 1, secondStep: normalized }
}

/** 按步长生成时/分/秒三列可选值列表（均从 0 起按列步进）。 */
export function getTimeOptions(step?: number): FitTimeOptions {
  const { hourStep, minuteStep, secondStep } = getTimeStepUnits(step)
  const build = (limit: number, stepSize: number): number[] => {
    const values: number[] = []
    for (let value = 0; value < limit; value += stepSize) values.push(value)
    return values
  }
  return {
    hours: build(24, hourStep),
    minutes: build(60, minuteStep),
    seconds: build(60, secondStep),
  }
}

/** 判断合法时间是否落在步长网格上（当日秒数能被步长整除）；非法时间返回 false。 */
export function isTimeOnStep(value: string, step?: number): boolean {
  const seconds = timeToSeconds(value)
  if (seconds === null) return false
  return seconds % normalizeTimeStep(step) === 0
}

/**
 * 将合法时间按步长向下（floor，默认）或向上（ceil）对齐到网格。
 * 非法时间或向上对齐越过当日范围（如 23:59:59 按 60 秒向上）返回 null。
 */
export function alignTimeToStep(
  value: string,
  step?: number,
  mode: 'floor' | 'ceil' = 'floor',
): string | null {
  const seconds = timeToSeconds(value)
  if (seconds === null) return null
  const stepSeconds = normalizeTimeStep(step)
  const aligned =
    mode === 'ceil'
      ? Math.ceil(seconds / stepSeconds) * stepSeconds
      : Math.floor(seconds / stepSeconds) * stepSeconds
  return secondsToTime(aligned)
}

/**
 * 判断时间是否落在 [min, max] 闭区间内；min/max 为空或非法时视为无界。
 * 非法时间值或 min 晚于 max 返回 false。
 */
export function isTimeInRange(value: string, min?: string | null, max?: string | null): boolean {
  if (!isValidTime(value)) return false
  if (min && isValidTime(min) && compareTime(value, min) < 0) return false
  if (max && isValidTime(max) && compareTime(value, max) > 0) return false
  return true
}

/**
 * 将合法时间钳制到 [min, max] 闭区间；非法时间或 min 晚于 max（空区间）返回 null。
 * min/max 为空或非法时视为无界。
 */
export function clampTimeToRange(
  value: string,
  min?: string | null,
  max?: string | null,
): string | null {
  if (!isValidTime(value)) return null
  const hasMin = Boolean(min && isValidTime(min))
  const hasMax = Boolean(max && isValidTime(max))
  if (hasMin && hasMax && compareTime(min!, max!) > 0) return null
  let result = value
  if (hasMin && compareTime(result, min!) < 0) result = min!
  if (hasMax && compareTime(result, max!) > 0) result = max!
  return result
}

/**
 * 归一化受控时间值：须为合法 HH:mm:ss、位于步长网格且处于 [min, max] 闭区间内，
 * 否则返回 null（拒绝非法输入并保持受控值一致）。min/max 非法时忽略。
 */
export function normalizeTimeValue(
  value: unknown,
  constraints: FitTimeConstraints = {},
): string | null {
  if (typeof value !== 'string') return null
  if (!isValidTime(value)) return null
  if (!isTimeOnStep(value, constraints.step)) return null
  if (!isTimeInRange(value, constraints.min, constraints.max)) return null
  return value
}
