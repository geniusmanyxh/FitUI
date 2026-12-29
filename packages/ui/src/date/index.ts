/**
 * FitUI 共享日期工具（纯函数，本地日历值约定）。
 *
 * 约定：日期字符串一律为 `YYYY-MM-DD` 本地日历值；解析、格式化、比较与加减
 * 均基于年月日分量或纯整数运算，**不经过 UTC 转换**，避免时区导致日期偏移。
 * 供 FitDatePicker / FitDateRangePicker / FitTimePicker 复用。
 */

/** 本地日历日期分量（月份 1-12，日 1-31）。 */
export interface FitDateParts {
  /** 四位年份（1-9999）。 */
  year: number
  /** 月份（1-12）。 */
  month: number
  /** 日（1-31）。 */
  day: number
}

/** 日历网格单元。 */
export interface FitCalendarCell {
  /** 单元格日期（YYYY-MM-DD）；超出支持年份范围时为空串。 */
  date: string
  /** 日（1-31）。 */
  day: number
  /** 是否属于目标月份。 */
  inMonth: boolean
}

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/
const MIN_YEAR = 1
const MAX_YEAR = 9999

/** 判断年份是否为闰年（公历规则：4 年一闰、100 年不闰、400 年再闰）。 */
export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
}

/** 返回指定年月的天数（month 为 1-12；非法年月返回 0）。 */
export function daysInMonth(year: number, month: number): number {
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) return 0
  if (month === 2) return isLeapYear(year) ? 29 : 28
  return month === 4 || month === 6 || month === 9 || month === 11 ? 30 : 31
}

/** 严格解析 YYYY-MM-DD 为本地日期分量；格式或日历非法（如 2023-02-29）返回 null。 */
export function parseDate(value: string): FitDateParts | null {
  const match = DATE_PATTERN.exec(value)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (year < MIN_YEAR || year > MAX_YEAR) return null
  if (month < 1 || month > 12) return null
  if (day < 1 || day > daysInMonth(year, month)) return null
  return { year, month, day }
}

/** 校验字符串是否为合法 YYYY-MM-DD 本地日期。 */
export function isValidDate(value: string): boolean {
  return parseDate(value) !== null
}

/** 将日期分量格式化为 YYYY-MM-DD（月/日补零；非法分量返回空串）。 */
export function formatDate(parts: FitDateParts): string {
  const { year, month, day } = parts
  if (!Number.isInteger(year) || year < MIN_YEAR || year > MAX_YEAR) return ''
  if (!Number.isInteger(month) || month < 1 || month > 12) return ''
  if (!Number.isInteger(day) || day < 1 || day > daysInMonth(year, month)) return ''
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

/** 按本地日历分量格式化 Date 对象（禁止 UTC 转换导致日期偏移）；非法 Date 返回空串。 */
export function formatLocalDate(date: Date): string {
  return formatDate({ year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate() })
}

/** 取当前本地日期 YYYY-MM-DD（可注入 now 便于测试）。 */
export function todayString(now: Date = new Date()): string {
  return formatLocalDate(now)
}

/**
 * 比较两个日期字符串：a 早于 b 返回负数，相等返回 0，a 晚于 b 返回正数。
 * 合法 YYYY-MM-DD 的字典序等价于本地日历先后；非法输入同样按字典序稳定比较。
 */
export function compareDate(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0
}

/** 公历日期 → 自 1970-01-01 起的天数（纯整数运算，Howard Hinnant 算法）。 */
function daysFromCivil(year: number, month: number, day: number): number {
  const y = month <= 2 ? year - 1 : year
  const era = Math.floor(y / 400)
  const yoe = y - era * 400
  const doy = Math.floor((153 * (month + (month > 2 ? -3 : 9)) + 2) / 5) + day - 1
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy
  return era * 146097 + doe - 719468
}

/** 自 1970-01-01 起的天数 → 公历日期分量（与 daysFromCivil 互逆）。 */
function civilFromDays(days: number): FitDateParts {
  const z = days + 719468
  const era = Math.floor(z / 146097)
  const doe = z - era * 146097
  const yoe = Math.floor(
    (doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365,
  )
  const y = yoe + era * 400
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100))
  const mp = Math.floor((5 * doy + 2) / 153)
  const day = doy - Math.floor((153 * mp + 2) / 5) + 1
  const month = mp + (mp < 10 ? 3 : -9)
  return { year: y + (month <= 2 ? 1 : 0), month, day }
}

/** 日期加减天数（跨月、跨年、闰年正确）；非法输入或越界返回 null。 */
export function addDays(value: string, amount: number): string | null {
  const parts = parseDate(value)
  if (!parts || !Number.isInteger(amount)) return null
  const next = civilFromDays(daysFromCivil(parts.year, parts.month, parts.day) + amount)
  return formatDate(next) || null
}

/** 日期加减月数（月末收敛：如 1-31 加 1 月 → 2-28/29）；非法输入或越界返回 null。 */
export function addMonths(value: string, amount: number): string | null {
  const parts = parseDate(value)
  if (!parts || !Number.isInteger(amount)) return null
  const total = parts.year * 12 + (parts.month - 1) + amount
  const year = Math.floor(total / 12)
  const month = total - year * 12 + 1
  if (year < MIN_YEAR || year > MAX_YEAR) return null
  const day = Math.min(parts.day, daysInMonth(year, month))
  return formatDate({ year, month, day })
}

/** 取指定日期所在月份的第一天；非法输入返回 null。 */
export function startOfMonth(value: string): string | null {
  const parts = parseDate(value)
  if (!parts) return null
  return formatDate({ year: parts.year, month: parts.month, day: 1 })
}

/** 取指定日期所在月份的最后一天；非法输入返回 null。 */
export function endOfMonth(value: string): string | null {
  const parts = parseDate(value)
  if (!parts) return null
  return formatDate({
    year: parts.year,
    month: parts.month,
    day: daysInMonth(parts.year, parts.month),
  })
}

/**
 * 判断日期是否落在 [min, max] 闭区间内；min/max 为空或非法时视为无界。
 * 非法日期值返回 false。
 */
export function isDateInRange(value: string, min?: string | null, max?: string | null): boolean {
  if (!isValidDate(value)) return false
  if (min && isValidDate(min) && compareDate(value, min) < 0) return false
  if (max && isValidDate(max) && compareDate(value, max) > 0) return false
  return true
}

/**
 * 校验日期区间：必须是长度为 2 的数组，起止均为合法 YYYY-MM-DD 且开始不晚于结束。
 * 结束早于开始、非法日期、非法结构或非字符串一律返回 false。
 */
export function isValidDateRange(value: unknown): value is [string, string] {
  if (!Array.isArray(value) || value.length !== 2) return false
  const start: unknown = value[0]
  const end: unknown = value[1]
  if (typeof start !== 'string' || typeof end !== 'string') return false
  if (!isValidDate(start) || !isValidDate(end)) return false
  return compareDate(start, end) <= 0
}

/**
 * 归一化日期区间：合法返回新的 [start, end] 副本，非法（含结束早于开始）返回 null。
 * 供受控 modelValue 输入拒绝非法值并保持受控值一致。
 */
export function normalizeDateRange(value: unknown): [string, string] | null {
  return isValidDateRange(value) ? [value[0], value[1]] : null
}

/** 返回星期几（0=周日 … 6=周六）；非法日期返回 null。 */
export function getWeekday(value: string): number | null {
  const parts = parseDate(value)
  if (!parts) return null
  return (((daysFromCivil(parts.year, parts.month, parts.day) + 4) % 7) + 7) % 7
}

/**
 * 生成指定年月的 6×7 日历网格（固定 42 格，含前后月补齐）。
 * weekStartsOn：0=周日起始，1=周一起始（默认 1）。非法年月返回空数组。
 */
export function getMonthGrid(
  year: number,
  month: number,
  weekStartsOn: 0 | 1 = 1,
): FitCalendarCell[] {
  if (!Number.isInteger(year) || year < MIN_YEAR || year > MAX_YEAR) return []
  if (!Number.isInteger(month) || month < 1 || month > 12) return []
  const firstDays = daysFromCivil(year, month, 1)
  const firstWeekday = (((firstDays + 4) % 7) + 7) % 7
  const offset = (firstWeekday - weekStartsOn + 7) % 7
  const startDays = firstDays - offset
  const cells: FitCalendarCell[] = []
  for (let i = 0; i < 42; i += 1) {
    const parts = civilFromDays(startDays + i)
    cells.push({
      date: formatDate(parts),
      day: parts.day,
      inMonth: parts.year === year && parts.month === month,
    })
  }
  return cells
}
