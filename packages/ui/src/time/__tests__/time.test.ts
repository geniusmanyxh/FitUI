import { describe, expect, it } from 'vitest'
import {
  alignTimeToStep,
  clampTimeToRange,
  compareTime,
  formatLocalTime,
  formatTime,
  getTimeOptions,
  getTimeStepUnits,
  isTimeInRange,
  isTimeOnStep,
  isValidTime,
  normalizeTimeStep,
  normalizeTimeValue,
  parseTime,
  secondsToTime,
  timeToSeconds,
} from '../index'

describe('time：解析与格式化（本地时间值，禁止 UTC 转换）', () => {
  it('parseTime：严格 HH:mm:ss 与时分秒范围校验', () => {
    expect(parseTime('00:00:00')).toEqual({ hour: 0, minute: 0, second: 0 })
    expect(parseTime('09:05:07')).toEqual({ hour: 9, minute: 5, second: 7 })
    expect(parseTime('23:59:59')).toEqual({ hour: 23, minute: 59, second: 59 })
    expect(parseTime('24:00:00')).toBeNull()
    expect(parseTime('23:60:00')).toBeNull()
    expect(parseTime('23:59:60')).toBeNull()
    expect(parseTime('9:00:00')).toBeNull()
    expect(parseTime('09:5:00')).toBeNull()
    expect(parseTime('09:05:7')).toBeNull()
    expect(parseTime('09:05')).toBeNull()
    expect(parseTime('09:05:07.5')).toBeNull()
    expect(parseTime(' 09:05:07')).toBeNull()
    expect(parseTime('09:05:07 ')).toBeNull()
    expect(parseTime('09-05-07')).toBeNull()
    expect(parseTime('09:05:07Z')).toBeNull()
    expect(parseTime('09:05:07+08:00')).toBeNull()
    expect(parseTime('１２:00:00')).toBeNull()
    expect(parseTime('bad')).toBeNull()
    expect(parseTime('')).toBeNull()
  })

  it('isValidTime：合法与非法输入', () => {
    expect(isValidTime('00:00:00')).toBe(true)
    expect(isValidTime('12:34:56')).toBe(true)
    expect(isValidTime('23:59:59')).toBe(true)
    expect(isValidTime('24:00:00')).toBe(false)
    expect(isValidTime('12:60:00')).toBe(false)
    expect(isValidTime('12:00:60')).toBe(false)
    expect(isValidTime('not-a-time')).toBe(false)
  })

  it('formatTime：补零与非法分量返回空串', () => {
    expect(formatTime({ hour: 0, minute: 0, second: 0 })).toBe('00:00:00')
    expect(formatTime({ hour: 9, minute: 5, second: 7 })).toBe('09:05:07')
    expect(formatTime({ hour: 23, minute: 59, second: 59 })).toBe('23:59:59')
    expect(formatTime({ hour: -1, minute: 0, second: 0 })).toBe('')
    expect(formatTime({ hour: 24, minute: 0, second: 0 })).toBe('')
    expect(formatTime({ hour: 1.5, minute: 0, second: 0 })).toBe('')
    expect(formatTime({ hour: Number.NaN, minute: 0, second: 0 })).toBe('')
    expect(formatTime({ hour: 0, minute: -1, second: 0 })).toBe('')
    expect(formatTime({ hour: 0, minute: 60, second: 0 })).toBe('')
    expect(formatTime({ hour: 0, minute: 1.5, second: 0 })).toBe('')
    expect(formatTime({ hour: 0, minute: 0, second: -1 })).toBe('')
    expect(formatTime({ hour: 0, minute: 0, second: 60 })).toBe('')
    expect(formatTime({ hour: 0, minute: 0, second: 1.5 })).toBe('')
  })

  it('formatLocalTime：按本地时分秒分量输出，不经过 UTC 转换', () => {
    expect(formatLocalTime(new Date(2024, 0, 1, 0, 5, 7))).toBe('00:05:07')
    expect(formatLocalTime(new Date(2024, 1, 29, 23, 59, 59))).toBe('23:59:59')
    expect(formatLocalTime(new Date(2024, 5, 15, 12, 30, 45))).toBe('12:30:45')
    expect(formatLocalTime(new Date(Number.NaN))).toBe('')
  })

  it('compareTime：按时间先后比较，非法输入按字典序稳定兜底', () => {
    expect(compareTime('09:00:00', '10:00:00')).toBeLessThan(0)
    expect(compareTime('23:59:59', '00:00:00')).toBeGreaterThan(0)
    expect(compareTime('12:30:45', '12:30:45')).toBe(0)
    expect(compareTime('bad', 'worse')).toBeLessThan(0)
    expect(compareTime('same', 'same')).toBe(0)
  })
})

describe('time：秒数换算', () => {
  it('timeToSeconds：合法时间换算与非法输入', () => {
    expect(timeToSeconds('00:00:00')).toBe(0)
    expect(timeToSeconds('01:02:03')).toBe(3723)
    expect(timeToSeconds('12:00:00')).toBe(43200)
    expect(timeToSeconds('23:59:59')).toBe(86399)
    expect(timeToSeconds('24:00:00')).toBeNull()
    expect(timeToSeconds('bad')).toBeNull()
  })

  it('secondsToTime：范围内整数换算与越界/非法输入', () => {
    expect(secondsToTime(0)).toBe('00:00:00')
    expect(secondsToTime(3723)).toBe('01:02:03')
    expect(secondsToTime(86399)).toBe('23:59:59')
    expect(secondsToTime(-1)).toBeNull()
    expect(secondsToTime(86400)).toBeNull()
    expect(secondsToTime(1.5)).toBeNull()
    expect(secondsToTime(Number.NaN)).toBeNull()
    expect(secondsToTime(Number.POSITIVE_INFINITY)).toBeNull()
  })

  it('timeToSeconds 与 secondsToTime 互逆', () => {
    for (const value of ['00:00:00', '09:30:15', '12:00:00', '23:59:59']) {
      const seconds = timeToSeconds(value)
      expect(seconds).not.toBeNull()
      expect(secondsToTime(seconds!)).toBe(value)
    }
  })
})

describe('time：步长与列选项', () => {
  it('normalizeTimeStep：合法步长原样返回，非法值回退 1', () => {
    for (const step of [
      1, 2, 3, 4, 5, 6, 10, 12, 15, 20, 30, 60, 120, 180, 300, 600, 900, 1200, 1800, 3600,
    ]) {
      expect(normalizeTimeStep(step), String(step)).toBe(step)
    }
    for (const step of [
      0,
      -1,
      7,
      8,
      9,
      16,
      18,
      24,
      25,
      36,
      40,
      45,
      48,
      50,
      90,
      100,
      144,
      150,
      200,
      225,
      240,
      360,
      400,
      450,
      720,
      7200,
      1.5,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      '60',
      null,
      undefined,
    ]) {
      expect(normalizeTimeStep(step), String(step)).toBe(1)
    }
  })

  it('getTimeStepUnits：秒级步长与分钟级步长拆分', () => {
    expect(getTimeStepUnits(1)).toEqual({ hourStep: 1, minuteStep: 1, secondStep: 1 })
    expect(getTimeStepUnits(15)).toEqual({ hourStep: 1, minuteStep: 1, secondStep: 15 })
    expect(getTimeStepUnits(30)).toEqual({ hourStep: 1, minuteStep: 1, secondStep: 30 })
    expect(getTimeStepUnits(60)).toEqual({ hourStep: 1, minuteStep: 1, secondStep: 60 })
    expect(getTimeStepUnits(120)).toEqual({ hourStep: 1, minuteStep: 2, secondStep: 60 })
    expect(getTimeStepUnits(300)).toEqual({ hourStep: 1, minuteStep: 5, secondStep: 60 })
    expect(getTimeStepUnits(900)).toEqual({ hourStep: 1, minuteStep: 15, secondStep: 60 })
    expect(getTimeStepUnits(1800)).toEqual({ hourStep: 1, minuteStep: 30, secondStep: 60 })
    expect(getTimeStepUnits(3600)).toEqual({ hourStep: 1, minuteStep: 60, secondStep: 60 })
    expect(getTimeStepUnits(7)).toEqual({ hourStep: 1, minuteStep: 1, secondStep: 1 })
    expect(getTimeStepUnits()).toEqual({ hourStep: 1, minuteStep: 1, secondStep: 1 })
  })

  it('getTimeOptions：按步长生成时/分/秒列选项', () => {
    const full = getTimeOptions(1)
    expect(full.hours).toHaveLength(24)
    expect(full.minutes).toHaveLength(60)
    expect(full.seconds).toHaveLength(60)
    expect(full.hours[0]).toBe(0)
    expect(full.hours[23]).toBe(23)
    expect(full.minutes[59]).toBe(59)
    expect(full.seconds[59]).toBe(59)

    const step15 = getTimeOptions(15)
    expect(step15.seconds).toEqual([0, 15, 30, 45])
    expect(step15.minutes).toHaveLength(60)

    const step60 = getTimeOptions(60)
    expect(step60.seconds).toEqual([0])
    expect(step60.minutes).toHaveLength(60)

    const step300 = getTimeOptions(300)
    expect(step300.minutes).toEqual([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55])
    expect(step300.seconds).toEqual([0])

    const step3600 = getTimeOptions(3600)
    expect(step3600.hours).toHaveLength(24)
    expect(step3600.minutes).toEqual([0])
    expect(step3600.seconds).toEqual([0])
  })

  it('isTimeOnStep：步长网格判定与非法输入', () => {
    expect(isTimeOnStep('12:00:00', 60)).toBe(true)
    expect(isTimeOnStep('12:00:30', 60)).toBe(false)
    expect(isTimeOnStep('12:05:00', 300)).toBe(true)
    expect(isTimeOnStep('12:07:00', 300)).toBe(false)
    expect(isTimeOnStep('12:00:15', 15)).toBe(true)
    expect(isTimeOnStep('12:00:16', 15)).toBe(false)
    expect(isTimeOnStep('12:00:00', 3600)).toBe(true)
    expect(isTimeOnStep('12:30:00', 3600)).toBe(false)
    expect(isTimeOnStep('12:00:31', 7)).toBe(true)
    expect(isTimeOnStep('bad', 60)).toBe(false)
    expect(isTimeOnStep('12:00:00')).toBe(true)
  })

  it('alignTimeToStep：向下/向上对齐与边界', () => {
    expect(alignTimeToStep('10:07:30', 60, 'floor')).toBe('10:07:00')
    expect(alignTimeToStep('10:07:30', 60, 'ceil')).toBe('10:08:00')
    expect(alignTimeToStep('10:07:30', 300, 'floor')).toBe('10:05:00')
    expect(alignTimeToStep('10:07:30', 300, 'ceil')).toBe('10:10:00')
    expect(alignTimeToStep('10:07:31', 15, 'floor')).toBe('10:07:30')
    expect(alignTimeToStep('10:07:31', 15, 'ceil')).toBe('10:07:45')
    expect(alignTimeToStep('10:07:30', 15, 'floor')).toBe('10:07:30')
    expect(alignTimeToStep('10:07:30', 15, 'ceil')).toBe('10:07:30')
    expect(alignTimeToStep('10:07:30', 1, 'floor')).toBe('10:07:30')
    expect(alignTimeToStep('10:07:30', 1, 'ceil')).toBe('10:07:30')
    expect(alignTimeToStep('10:07:30', 60)).toBe('10:07:00')
    expect(alignTimeToStep('00:00:00', 60, 'floor')).toBe('00:00:00')
    expect(alignTimeToStep('23:59:59', 60, 'floor')).toBe('23:59:00')
    expect(alignTimeToStep('23:59:59', 60, 'ceil')).toBeNull()
    expect(alignTimeToStep('23:59:59', 3600, 'ceil')).toBeNull()
    expect(alignTimeToStep('23:59:59', 3600, 'floor')).toBe('23:00:00')
    expect(alignTimeToStep('10:07:30', 7, 'floor')).toBe('10:07:30')
    expect(alignTimeToStep('bad', 60)).toBeNull()
  })
})

describe('time：范围、钳制与归一化', () => {
  it('isTimeInRange：闭区间、无界、非法边界忽略与非法值', () => {
    expect(isTimeInRange('12:00:00', '09:00:00', '18:00:00')).toBe(true)
    expect(isTimeInRange('09:00:00', '09:00:00', '18:00:00')).toBe(true)
    expect(isTimeInRange('18:00:00', '09:00:00', '18:00:00')).toBe(true)
    expect(isTimeInRange('08:59:59', '09:00:00', '18:00:00')).toBe(false)
    expect(isTimeInRange('18:00:01', '09:00:00', '18:00:00')).toBe(false)
    expect(isTimeInRange('12:00:00')).toBe(true)
    expect(isTimeInRange('12:00:00', null, null)).toBe(true)
    expect(isTimeInRange('bad', '09:00:00', '18:00:00')).toBe(false)
    expect(isTimeInRange('12:00:00', 'bad', 'also-bad')).toBe(true)
    expect(isTimeInRange('12:00:00', '18:00:00', '09:00:00')).toBe(false)
  })

  it('clampTimeToRange：越界钳制到边界、非法输入与空区间', () => {
    expect(clampTimeToRange('12:00:00', '09:00:00', '18:00:00')).toBe('12:00:00')
    expect(clampTimeToRange('08:00:00', '09:00:00', '18:00:00')).toBe('09:00:00')
    expect(clampTimeToRange('19:00:00', '09:00:00', '18:00:00')).toBe('18:00:00')
    expect(clampTimeToRange('12:00:00')).toBe('12:00:00')
    expect(clampTimeToRange('12:00:00', null, null)).toBe('12:00:00')
    expect(clampTimeToRange('12:00:00', 'bad', 'also-bad')).toBe('12:00:00')
    expect(clampTimeToRange('08:00:00', 'bad', '09:00:00')).toBe('08:00:00')
    expect(clampTimeToRange('19:00:00', '18:00:00', 'bad')).toBe('19:00:00')
    expect(clampTimeToRange('12:00:00', '18:00:00', '09:00:00')).toBeNull()
    expect(clampTimeToRange('09:00:00', '09:00:00', '09:00:00')).toBe('09:00:00')
    expect(clampTimeToRange('bad', '09:00:00', '18:00:00')).toBeNull()
  })

  it('normalizeTimeValue：合法值原样返回，非法格式/越界/非步长/非字符串拒绝', () => {
    expect(normalizeTimeValue('09:30:00')).toBe('09:30:00')
    expect(normalizeTimeValue('09:30:00', { step: 60 })).toBe('09:30:00')
    expect(normalizeTimeValue('09:30:30', { step: 60 })).toBeNull()
    expect(normalizeTimeValue('09:30:15', { step: 15 })).toBe('09:30:15')
    expect(normalizeTimeValue('09:30:16', { step: 15 })).toBeNull()
    expect(normalizeTimeValue('09:30:00', { min: '09:30:00', max: '18:00:00' })).toBe('09:30:00')
    expect(normalizeTimeValue('18:00:00', { min: '09:30:00', max: '18:00:00' })).toBe('18:00:00')
    expect(normalizeTimeValue('09:29:59', { min: '09:30:00' })).toBeNull()
    expect(normalizeTimeValue('18:00:01', { max: '18:00:00' })).toBeNull()
    expect(normalizeTimeValue('12:00:00', { min: 'bad', max: 'also-bad' })).toBe('12:00:00')
    expect(normalizeTimeValue('12:00:00', { min: '18:00:00', max: '09:00:00' })).toBeNull()
    expect(normalizeTimeValue('12:00:00', { step: 7 })).toBe('12:00:00')
    expect(normalizeTimeValue('24:00:00')).toBeNull()
    expect(normalizeTimeValue('9:00:00')).toBeNull()
    expect(normalizeTimeValue('bad')).toBeNull()
    expect(normalizeTimeValue('')).toBeNull()
    expect(normalizeTimeValue(null)).toBeNull()
    expect(normalizeTimeValue(undefined)).toBeNull()
    expect(normalizeTimeValue(123)).toBeNull()
    expect(normalizeTimeValue({ hour: 1 })).toBeNull()
  })
})
