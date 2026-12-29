import { describe, expect, it } from 'vitest'
import {
  addDays,
  addMonths,
  compareDate,
  daysInMonth,
  endOfMonth,
  formatDate,
  formatLocalDate,
  getMonthGrid,
  getWeekday,
  isDateInRange,
  isLeapYear,
  isValidDate,
  isValidDateRange,
  normalizeDateRange,
  parseDate,
  startOfMonth,
  todayString,
} from '../index'

describe('date：闰年与月天数', () => {
  it('isLeapYear：4 年一闰、100 年不闰、400 年再闰', () => {
    expect(isLeapYear(2024)).toBe(true)
    expect(isLeapYear(2023)).toBe(false)
    expect(isLeapYear(1900)).toBe(false)
    expect(isLeapYear(2000)).toBe(true)
    expect(isLeapYear(2100)).toBe(false)
    expect(isLeapYear(2400)).toBe(true)
  })

  it('daysInMonth：大小月、闰年二月与非法年月', () => {
    expect(daysInMonth(2024, 2)).toBe(29)
    expect(daysInMonth(2023, 2)).toBe(28)
    expect(daysInMonth(2024, 4)).toBe(30)
    expect(daysInMonth(2024, 1)).toBe(31)
    expect(daysInMonth(2024, 12)).toBe(31)
    expect(daysInMonth(2024, 0)).toBe(0)
    expect(daysInMonth(2024, 13)).toBe(0)
    expect(daysInMonth(2024.5, 2)).toBe(0)
    expect(daysInMonth(2024, 2.5)).toBe(0)
  })
})

describe('date：解析与格式化（本地日历值，禁止 UTC 偏移）', () => {
  it('parseDate：严格 YYYY-MM-DD 与真实日历校验', () => {
    expect(parseDate('2024-02-29')).toEqual({ year: 2024, month: 2, day: 29 })
    expect(parseDate('2023-02-29')).toBeNull()
    expect(parseDate('2024-02-30')).toBeNull()
    expect(parseDate('2024-04-31')).toBeNull()
    expect(parseDate('2024-13-01')).toBeNull()
    expect(parseDate('2024-00-10')).toBeNull()
    expect(parseDate('2024-01-00')).toBeNull()
    expect(parseDate('0000-01-01')).toBeNull()
    expect(parseDate('2024-1-1')).toBeNull()
    expect(parseDate('2024/01/01')).toBeNull()
    expect(parseDate('2024-01-01T00:00:00Z')).toBeNull()
    expect(parseDate(' 2024-01-01')).toBeNull()
    expect(parseDate('')).toBeNull()
  })

  it('isValidDate：合法与非法输入', () => {
    expect(isValidDate('2024-02-29')).toBe(true)
    expect(isValidDate('2023-02-29')).toBe(false)
    expect(isValidDate('not-a-date')).toBe(false)
  })

  it('formatDate：补零与非法分量返回空串', () => {
    expect(formatDate({ year: 2024, month: 2, day: 29 })).toBe('2024-02-29')
    expect(formatDate({ year: 99, month: 1, day: 1 })).toBe('0099-01-01')
    expect(formatDate({ year: 0, month: 1, day: 1 })).toBe('')
    expect(formatDate({ year: 10000, month: 1, day: 1 })).toBe('')
    expect(formatDate({ year: 2024.5, month: 1, day: 1 })).toBe('')
    expect(formatDate({ year: 2024, month: 0, day: 1 })).toBe('')
    expect(formatDate({ year: 2024, month: 13, day: 1 })).toBe('')
    expect(formatDate({ year: 2024, month: 2, day: 30 })).toBe('')
    expect(formatDate({ year: 2024, month: 1, day: 0 })).toBe('')
    expect(formatDate({ year: 2024, month: 1, day: 1.5 })).toBe('')
  })

  it('formatLocalDate / todayString：按本地日历分量输出，不经过 UTC 转换', () => {
    // 本地零点后半小时：UTC+ 时区下 UTC 日期为前一天，仍须输出本地日期
    expect(formatLocalDate(new Date(2024, 0, 1, 0, 30))).toBe('2024-01-01')
    expect(formatLocalDate(new Date(2024, 1, 29, 23, 59, 59))).toBe('2024-02-29')
    expect(formatLocalDate(new Date(Number.NaN))).toBe('')
    expect(todayString(new Date(2024, 4, 6, 12))).toBe('2024-05-06')
    const today = todayString()
    expect(isValidDate(today)).toBe(true)
    const now = new Date()
    expect(today).toBe(
      `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
        now.getDate(),
      ).padStart(2, '0')}`,
    )
  })

  it('compareDate：按本地日期先后比较，非法输入按字典序稳定兜底', () => {
    expect(compareDate('2024-01-01', '2024-01-02')).toBeLessThan(0)
    expect(compareDate('2024-02-01', '2024-01-31')).toBeGreaterThan(0)
    expect(compareDate('2024-02-29', '2024-02-29')).toBe(0)
    expect(compareDate('bad', 'worse')).toBeLessThan(0)
    expect(compareDate('same', 'same')).toBe(0)
  })
})

describe('date：加减日 / 月（跨月、跨年、闰年与月末收敛）', () => {
  it('addDays：闰年二月、跨月、跨年、负向与 0', () => {
    expect(addDays('2024-02-28', 1)).toBe('2024-02-29')
    expect(addDays('2024-02-28', 2)).toBe('2024-03-01')
    expect(addDays('2023-02-28', 1)).toBe('2023-03-01')
    expect(addDays('2024-12-31', 1)).toBe('2025-01-01')
    expect(addDays('2024-01-01', -1)).toBe('2023-12-31')
    expect(addDays('2024-03-01', -1)).toBe('2024-02-29')
    expect(addDays('2024-01-01', 0)).toBe('2024-01-01')
    expect(addDays('2024-01-01', 365)).toBe('2024-12-31')
    expect(addDays('2024-01-01', 366)).toBe('2025-01-01')
    // 两位年份不得被 Date 构造器映射到 19xx
    expect(addDays('0099-12-31', 1)).toBe('0100-01-01')
    expect(addDays('0100-01-01', -1)).toBe('0099-12-31')
  })

  it('addDays：非法输入与越界返回 null', () => {
    expect(addDays('2024-02-30', 1)).toBeNull()
    expect(addDays('bad', 1)).toBeNull()
    expect(addDays('2024-01-01', 1.5)).toBeNull()
    expect(addDays('0001-01-01', -1)).toBeNull()
    expect(addDays('9999-12-31', 1)).toBeNull()
  })

  it('addMonths：月末收敛、跨年与负向', () => {
    expect(addMonths('2024-01-31', 1)).toBe('2024-02-29')
    expect(addMonths('2023-01-31', 1)).toBe('2023-02-28')
    expect(addMonths('2024-03-31', -1)).toBe('2024-02-29')
    expect(addMonths('2024-12-31', 1)).toBe('2025-01-31')
    expect(addMonths('2024-01-15', -1)).toBe('2023-12-15')
    expect(addMonths('2024-01-15', -13)).toBe('2022-12-15')
    expect(addMonths('2024-01-15', 0)).toBe('2024-01-15')
    expect(addMonths('2024-01-15', 12)).toBe('2025-01-15')
  })

  it('addMonths：非法输入与越界返回 null', () => {
    expect(addMonths('2024-02-30', 1)).toBeNull()
    expect(addMonths('bad', 1)).toBeNull()
    expect(addMonths('2024-01-01', 0.5)).toBeNull()
    expect(addMonths('0001-01-01', -1)).toBeNull()
    expect(addMonths('9999-12-01', 1)).toBeNull()
  })

  it('startOfMonth / endOfMonth：月初、月末与非法输入', () => {
    expect(startOfMonth('2024-02-15')).toBe('2024-02-01')
    expect(endOfMonth('2024-02-15')).toBe('2024-02-29')
    expect(endOfMonth('2023-02-15')).toBe('2023-02-28')
    expect(startOfMonth('bad')).toBeNull()
    expect(endOfMonth('bad')).toBeNull()
  })
})

describe('date：区间、星期与日历网格', () => {
  it('isDateInRange：闭区间、无界、非法边界忽略与非法值', () => {
    expect(isDateInRange('2024-06-15', '2024-06-01', '2024-06-30')).toBe(true)
    expect(isDateInRange('2024-06-01', '2024-06-01', '2024-06-30')).toBe(true)
    expect(isDateInRange('2024-06-30', '2024-06-01', '2024-06-30')).toBe(true)
    expect(isDateInRange('2024-05-31', '2024-06-01', '2024-06-30')).toBe(false)
    expect(isDateInRange('2024-07-01', '2024-06-01', '2024-06-30')).toBe(false)
    expect(isDateInRange('2024-06-15')).toBe(true)
    expect(isDateInRange('2024-06-15', null, null)).toBe(true)
    expect(isDateInRange('bad', '2024-06-01', '2024-06-30')).toBe(false)
    expect(isDateInRange('2024-06-15', 'bad', 'also-bad')).toBe(true)
  })

  it('getWeekday：0=周日 … 6=周六，非法输入返回 null', () => {
    expect(getWeekday('1970-01-01')).toBe(4)
    expect(getWeekday('2024-01-01')).toBe(1)
    expect(getWeekday('2023-12-31')).toBe(0)
    expect(getWeekday('2024-02-29')).toBe(4)
    expect(getWeekday('bad')).toBeNull()
  })

  it('getMonthGrid：周一起始 6×7 网格，含跨月补齐与 inMonth 标记', () => {
    const grid = getMonthGrid(2024, 2)
    expect(grid).toHaveLength(42)
    expect(grid[0]).toEqual({ date: '2024-01-29', day: 29, inMonth: false })
    expect(grid[3]).toEqual({ date: '2024-02-01', day: 1, inMonth: true })
    expect(grid[31]).toEqual({ date: '2024-02-29', day: 29, inMonth: true })
    expect(grid[41]).toEqual({ date: '2024-03-10', day: 10, inMonth: false })
    expect(grid.filter((cell) => cell.inMonth)).toHaveLength(29)
  })

  it('getMonthGrid：周日起始与平年二月', () => {
    const sundayGrid = getMonthGrid(2024, 2, 0)
    expect(sundayGrid).toHaveLength(42)
    expect(sundayGrid[0]).toEqual({ date: '2024-01-28', day: 28, inMonth: false })
    expect(sundayGrid[4]).toEqual({ date: '2024-02-01', day: 1, inMonth: true })
    const feb2023 = getMonthGrid(2023, 2)
    expect(feb2023.filter((cell) => cell.inMonth)).toHaveLength(28)
    expect(feb2023[0]!.date).toBe('2023-01-30')
  })

  it('getMonthGrid：非法年月返回空数组；超出支持年份的补齐格日期为空串', () => {
    expect(getMonthGrid(2024, 0)).toEqual([])
    expect(getMonthGrid(2024, 13)).toEqual([])
    expect(getMonthGrid(0, 1)).toEqual([])
    expect(getMonthGrid(2024.5, 1)).toEqual([])
    const edge = getMonthGrid(9999, 12)
    expect(edge).toHaveLength(42)
    expect(edge.some((cell) => cell.date === '')).toBe(true)
  })
})

describe('date：日期区间校验与归一化', () => {
  it('isValidDateRange：合法区间（同日、跨月、跨年、闰年、月末）', () => {
    expect(isValidDateRange(['2024-02-29', '2024-02-29'])).toBe(true)
    expect(isValidDateRange(['2024-01-31', '2024-02-29'])).toBe(true)
    expect(isValidDateRange(['2024-12-31', '2025-01-01'])).toBe(true)
    expect(isValidDateRange(['2023-02-28', '2023-03-01'])).toBe(true)
    expect(isValidDateRange(['0001-01-01', '9999-12-31'])).toBe(true)
  })

  it('isValidDateRange：结束早于开始、非法日期、非法结构与非字符串一律拒绝', () => {
    expect(isValidDateRange(['2024-03-01', '2024-02-29'])).toBe(false)
    expect(isValidDateRange(['2024-12-31', '2024-12-30'])).toBe(false)
    expect(isValidDateRange(['2023-02-29', '2023-03-01'])).toBe(false)
    expect(isValidDateRange(['2024-02-30', '2024-03-01'])).toBe(false)
    expect(isValidDateRange(['2024-01-01', '2024-13-01'])).toBe(false)
    expect(isValidDateRange(['2024-01-01'])).toBe(false)
    expect(isValidDateRange(['2024-01-01', '2024-01-02', '2024-01-03'])).toBe(false)
    expect(isValidDateRange([])).toBe(false)
    expect(isValidDateRange(null)).toBe(false)
    expect(isValidDateRange(undefined)).toBe(false)
    expect(isValidDateRange('2024-01-01')).toBe(false)
    expect(isValidDateRange([20240101, 20240102])).toBe(false)
    expect(isValidDateRange(['2024-01-01', null])).toBe(false)
    expect(isValidDateRange({ start: '2024-01-01', end: '2024-01-02' })).toBe(false)
  })

  it('normalizeDateRange：合法返回新数组副本，非法返回 null', () => {
    const source: [string, string] = ['2024-02-29', '2024-03-01']
    const normalized = normalizeDateRange(source)
    expect(normalized).toEqual(['2024-02-29', '2024-03-01'])
    expect(normalized).not.toBe(source)
    expect(normalizeDateRange(['2024-03-01', '2024-02-29'])).toBeNull()
    expect(normalizeDateRange(['bad', '2024-03-01'])).toBeNull()
    expect(normalizeDateRange(null)).toBeNull()
    expect(normalizeDateRange(['2024-01-01', '2024-01-01'])).toEqual(['2024-01-01', '2024-01-01'])
  })
})
