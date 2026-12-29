import { describe, expect, it } from 'vitest'
import {
  fitLocaleMessages,
  getFitLocaleMessages,
  resolveFitLocale,
  type FitLocaleMessages,
} from '../messages'

function shape(value: unknown): unknown {
  if (typeof value === 'function') return 'function'
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, child]) => [key, shape(child)]),
    )
  }
  return typeof value
}

function collectFunctions(
  value: unknown,
  path = '',
): Array<{ path: string; fn: (arg: unknown) => unknown }> {
  if (typeof value === 'function') {
    return [{ path, fn: value as (arg: unknown) => unknown }]
  }
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([key, child]) =>
      collectFunctions(child, path ? `${path}.${key}` : key),
    )
  }
  return []
}

describe('FitUI 文案字典', () => {
  it('内置 zh-CN 与 en-US 结构完全一致（键类型安全）', () => {
    expect(shape(fitLocaleMessages['zh-CN'])).toEqual(shape(fitLocaleMessages['en-US']))
    expect(Object.keys(fitLocaleMessages).sort()).toEqual(['en-US', 'zh-CN'])
  })

  it('zh-CN 默认文案保持既有中文契约', () => {
    const zh = fitLocaleMessages['zh-CN']
    expect(zh.pagination.ariaLabel).toBe('分页')
    expect(zh.pagination.total(100)).toBe('共 100 条')
    expect(zh.pagination.prev).toBe('上一页')
    expect(zh.pagination.next).toBe('下一页')
    expect(zh.pagination.page(3)).toBe('第 3 页')
    expect(zh.pagination.jumperPrefix).toBe('前往')
    expect(zh.pagination.jumperSuffix).toBe('页')
    expect(zh.pagination.jumperLabel).toBe('前往页码')
    expect(zh.pagination.sizesLabel).toBe('每页条数')
    expect(zh.pagination.sizeOption(20)).toBe('20 条/页')
    expect(zh.table.empty).toBe('暂无数据')
    expect(zh.table.sum).toBe('合计')
    expect(zh.table.selectAll).toBe('全选')
    expect(zh.table.selectRow(2)).toBe('选择第 2 行')
    expect(zh.table.sortBy('姓名')).toBe('按姓名排序')
    expect(zh.select.placeholder).toBe('请选择')
    expect(zh.select.noData).toBe('暂无数据')
    expect(zh.select.noMatch).toBe('无匹配数据')
    expect(zh.select.clear).toBe('清空')
    expect(zh.select.removeTag('选项')).toBe('移除 选项')
    expect(zh.select.loading).toBe('加载中…')
    expect(zh.select.error).toBe('加载失败')
    expect(zh.select.retry).toBe('重试')
    expect(zh.select.hiddenTags(2, '甲、乙')).toBe('还有 2 项未显示：甲、乙')
    expect(zh.form.required).toBe('此字段为必填项')
    expect(zh.form.validateFailed).toBe('校验未通过')
    expect(zh.form.type.string).toBe('应为字符串')
    expect(zh.form.type.email).toBe('应为合法邮箱')
    expect(zh.form.minNumber(18)).toBe('不能小于 18')
    expect(zh.form.minLength(3)).toBe('长度不能少于 3')
    expect(zh.form.maxNumber(60)).toBe('不能大于 60')
    expect(zh.form.maxLength(10)).toBe('长度不能超过 10')
    expect(zh.form.len(4)).toBe('长度应为 4')
    expect(zh.form.pattern).toBe('格式不正确')
    expect(zh.dialog).toEqual({ close: '关闭', cancel: '取消', confirm: '确定' })
    expect(zh.drawer.close).toBe('关闭')
    expect(zh.empty.description).toBe('暂无数据')
    expect(zh.loading.text).toBe('加载中')
    expect(zh.alert.close).toBe('关闭提示')
    expect(zh.message.close).toBe('关闭消息')
    expect(zh.notification.close).toBe('关闭通知')
    expect(zh.tag.close).toBe('关闭标签')
    expect(zh.input).toEqual({ clear: '清空', showPassword: '显示密码', hidePassword: '隐藏密码' })
    expect(zh.inputNumber).toEqual({ decrease: '减少', increase: '增加' })
    expect(zh.tabs).toEqual({ ariaLabel: '标签页', add: '新增标签页' })
    expect(zh.menu.ariaLabel).toBe('导航菜单')
    expect(zh.progress.ariaLabel).toBe('进度')
    expect(zh.breadcrumb.ariaLabel).toBe('面包屑')
    expect(zh.codeBlock).toEqual({
      title: '代码示例',
      copy: '复制代码',
      copied: '已复制',
      copyFailed: '复制失败',
    })
    expect(zh.datePicker).toEqual({
      placeholder: '请选择日期',
      clear: '清空',
      prevMonth: '上一月',
      nextMonth: '下一月',
      dialogLabel: '选择日期',
      monthLabel: zh.datePicker.monthLabel,
      dayLabel: zh.datePicker.dayLabel,
      weekdays: ['一', '二', '三', '四', '五', '六', '日'],
    })
    expect(zh.datePicker.monthLabel(2026, 12)).toBe('2026年12月')
    expect(zh.datePicker.dayLabel(2026, 12, 1)).toBe('2026年12月1日')
    expect(zh.dateRangePicker).toEqual({
      placeholder: '请选择日期范围',
      clear: '清空',
      prevMonth: '上一月',
      nextMonth: '下一月',
      dialogLabel: '选择日期范围',
      separator: '至',
      monthLabel: zh.dateRangePicker.monthLabel,
      dayLabel: zh.dateRangePicker.dayLabel,
      weekdays: ['一', '二', '三', '四', '五', '六', '日'],
    })
    expect(zh.dateRangePicker.monthLabel(2026, 12)).toBe('2026年12月')
    expect(zh.dateRangePicker.dayLabel(2026, 12, 1)).toBe('2026年12月1日')
    expect(zh.timePicker).toEqual({
      placeholder: '请选择时间',
      clear: '清空',
      dialogLabel: '选择时间',
      hourLabel: '时',
      minuteLabel: '分',
      secondLabel: '秒',
    })
    expect(zh.upload).toEqual({
      ariaLabel: '文件上传',
      selectFile: '选择文件',
      dropText: '将文件拖到此处，或点击选择',
      dropHint: '支持拖拽上传',
      remove: zh.upload.remove,
      cancel: zh.upload.cancel,
      retry: zh.upload.retry,
      progressLabel: zh.upload.progressLabel,
      ready: '待上传',
      uploading: '上传中',
      success: '上传成功',
      error: '上传失败',
      cancelled: '已取消',
    })
    expect(zh.upload.remove('a.txt')).toBe('移除 a.txt')
    expect(zh.upload.cancel('a.txt')).toBe('取消上传 a.txt')
    expect(zh.upload.retry('a.txt')).toBe('重试上传 a.txt')
    expect(zh.upload.progressLabel('a.txt')).toBe('上传进度：a.txt')
  })

  it('en-US 文案完整且插值正确（含单复数）', () => {
    const en = fitLocaleMessages['en-US']
    expect(en.pagination.ariaLabel).toBe('Pagination')
    expect(en.pagination.total(1)).toBe('Total 1 item')
    expect(en.pagination.total(100)).toBe('Total 100 items')
    expect(en.pagination.prev).toBe('Previous page')
    expect(en.pagination.next).toBe('Next page')
    expect(en.pagination.page(3)).toBe('Page 3')
    expect(en.pagination.jumperPrefix).toBe('Go to')
    expect(en.pagination.jumperSuffix).toBe('page')
    expect(en.pagination.jumperLabel).toBe('Go to page')
    expect(en.pagination.sizesLabel).toBe('Items per page')
    expect(en.pagination.sizeOption(20)).toBe('20 / page')
    expect(en.table.empty).toBe('No data')
    expect(en.table.sum).toBe('Total')
    expect(en.table.selectAll).toBe('Select all')
    expect(en.table.selectRow(2)).toBe('Select row 2')
    expect(en.table.sortBy('Name')).toBe('Sort by Name')
    expect(en.select.placeholder).toBe('Please select')
    expect(en.select.noData).toBe('No data')
    expect(en.select.noMatch).toBe('No matching data')
    expect(en.select.clear).toBe('Clear')
    expect(en.select.removeTag('Option')).toBe('Remove Option')
    expect(en.select.loading).toBe('Loading…')
    expect(en.select.error).toBe('Failed to load')
    expect(en.select.retry).toBe('Retry')
    expect(en.select.hiddenTags(2, 'A, B')).toBe('2 more selected: A, B')
    expect(en.form.required).toBe('This field is required')
    expect(en.form.validateFailed).toBe('Validation failed')
    expect(en.form.type.string).toBe('Must be a string')
    expect(en.form.type.email).toBe('Must be a valid email address')
    expect(en.form.minNumber(18)).toBe('Must be at least 18')
    expect(en.form.minLength(3)).toBe('Must be at least 3 characters')
    expect(en.form.maxNumber(60)).toBe('Must be at most 60')
    expect(en.form.maxLength(10)).toBe('Must be at most 10 characters')
    expect(en.form.len(4)).toBe('Must be exactly 4 characters')
    expect(en.form.pattern).toBe('Invalid format')
    expect(en.dialog).toEqual({ close: 'Close', cancel: 'Cancel', confirm: 'Confirm' })
    expect(en.drawer.close).toBe('Close')
    expect(en.empty.description).toBe('No data')
    expect(en.loading.text).toBe('Loading')
    expect(en.alert.close).toBe('Close alert')
    expect(en.message.close).toBe('Close message')
    expect(en.notification.close).toBe('Close notification')
    expect(en.tag.close).toBe('Close tag')
    expect(en.input).toEqual({
      clear: 'Clear',
      showPassword: 'Show password',
      hidePassword: 'Hide password',
    })
    expect(en.inputNumber).toEqual({ decrease: 'Decrease', increase: 'Increase' })
    expect(en.tabs).toEqual({ ariaLabel: 'Tabs', add: 'Add tab' })
    expect(en.menu.ariaLabel).toBe('Navigation menu')
    expect(en.progress.ariaLabel).toBe('Progress')
    expect(en.breadcrumb.ariaLabel).toBe('Breadcrumb')
    expect(en.codeBlock).toEqual({
      title: 'Code example',
      copy: 'Copy code',
      copied: 'Copied',
      copyFailed: 'Copy failed',
    })
    expect(en.datePicker).toEqual({
      placeholder: 'Select date',
      clear: 'Clear',
      prevMonth: 'Previous month',
      nextMonth: 'Next month',
      dialogLabel: 'Choose date',
      monthLabel: en.datePicker.monthLabel,
      dayLabel: en.datePicker.dayLabel,
      weekdays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    })
    expect(en.datePicker.monthLabel(2026, 12)).toBe('December 2026')
    expect(en.datePicker.monthLabel(2026, 1)).toBe('January 2026')
    expect(en.datePicker.dayLabel(2026, 12, 1)).toBe('12/1/2026')
    expect(en.dateRangePicker).toEqual({
      placeholder: 'Select date range',
      clear: 'Clear',
      prevMonth: 'Previous month',
      nextMonth: 'Next month',
      dialogLabel: 'Choose date range',
      separator: 'to',
      monthLabel: en.dateRangePicker.monthLabel,
      dayLabel: en.dateRangePicker.dayLabel,
      weekdays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    })
    expect(en.dateRangePicker.monthLabel(2026, 12)).toBe('December 2026')
    expect(en.dateRangePicker.monthLabel(2026, 1)).toBe('January 2026')
    expect(en.dateRangePicker.dayLabel(2026, 12, 1)).toBe('12/1/2026')
    expect(en.timePicker).toEqual({
      placeholder: 'Select time',
      clear: 'Clear',
      dialogLabel: 'Choose time',
      hourLabel: 'Hour',
      minuteLabel: 'Minute',
      secondLabel: 'Second',
    })
    expect(en.upload).toEqual({
      ariaLabel: 'File upload',
      selectFile: 'Choose file',
      dropText: 'Drop files here or click to select',
      dropHint: 'Drag and drop supported',
      remove: en.upload.remove,
      cancel: en.upload.cancel,
      retry: en.upload.retry,
      progressLabel: en.upload.progressLabel,
      ready: 'Ready',
      uploading: 'Uploading',
      success: 'Uploaded',
      error: 'Upload failed',
      cancelled: 'Cancelled',
    })
    expect(en.upload.remove('a.txt')).toBe('Remove a.txt')
    expect(en.upload.cancel('a.txt')).toBe('Cancel upload a.txt')
    expect(en.upload.retry('a.txt')).toBe('Retry upload a.txt')
    expect(en.upload.progressLabel('a.txt')).toBe('Upload progress: a.txt')
  })

  it('字典内全部插值函数可调用且返回非空字符串', () => {
    for (const locale of ['zh-CN', 'en-US'] as const) {
      const functions = collectFunctions(fitLocaleMessages[locale])
      expect(functions.length).toBeGreaterThan(0)
      for (const { path, fn } of functions) {
        const result = fn(1)
        expect(typeof result, path).toBe('string')
        expect((result as string).length, path).toBeGreaterThan(0)
      }
    }
  })

  it('resolveFitLocale：仅识别 zh-CN / en-US，其余回退 zh-CN', () => {
    expect(resolveFitLocale('zh-CN')).toBe('zh-CN')
    expect(resolveFitLocale('en-US')).toBe('en-US')
    expect(resolveFitLocale('fr-FR')).toBe('zh-CN')
    expect(resolveFitLocale('')).toBe('zh-CN')
    expect(resolveFitLocale(undefined)).toBe('zh-CN')
    expect(resolveFitLocale('EN-US')).toBe('zh-CN')
    expect(resolveFitLocale(null as unknown as string)).toBe('zh-CN')
    expect(resolveFitLocale(123 as unknown as string)).toBe('zh-CN')
  })

  it('getFitLocaleMessages：按语言取字典，未知回退中文', () => {
    expect(getFitLocaleMessages('zh-CN')).toBe(fitLocaleMessages['zh-CN'])
    expect(getFitLocaleMessages('en-US')).toBe(fitLocaleMessages['en-US'])
    expect(getFitLocaleMessages('fr-FR')).toBe(fitLocaleMessages['zh-CN'])
    expect(getFitLocaleMessages('')).toBe(fitLocaleMessages['zh-CN'])
    expect(getFitLocaleMessages()).toBe(fitLocaleMessages['zh-CN'])
    const messages: FitLocaleMessages = getFitLocaleMessages('en-US')
    expect(messages.empty.description).toBe('No data')
  })
})
