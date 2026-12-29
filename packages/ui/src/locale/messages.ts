import type { FitFormRuleType } from '../form/types'

/** 内置语言标记（首批支持 zh-CN / en-US，未识别值回退 zh-CN）。 */
export type FitLocale = 'zh-CN' | 'en-US'

/** 分页文案。 */
export interface FitPaginationLocaleMessages {
  /** 根 nav 无障碍名称。 */
  ariaLabel: string
  /** 总条数文案。 */
  total: (total: number) => string
  /** 上一页按钮无障碍名称。 */
  prev: string
  /** 下一页按钮无障碍名称。 */
  next: string
  /** 页码按钮无障碍名称。 */
  page: (page: number) => string
  /** 跳页前缀文案。 */
  jumperPrefix: string
  /** 跳页后缀文案。 */
  jumperSuffix: string
  /** 跳页输入框无障碍名称。 */
  jumperLabel: string
  /** 每页条数下拉无障碍名称。 */
  sizesLabel: string
  /** 每页条数选项文案。 */
  sizeOption: (size: number) => string
}

/** 表格文案。 */
export interface FitTableLocaleMessages {
  /** 空数据文案。 */
  empty: string
  /** 合计行首列文案。 */
  sum: string
  /** 全选复选框无障碍文本。 */
  selectAll: string
  /** 行选择复选框无障碍文本。 */
  selectRow: (index: number) => string
  /** 排序按钮无障碍名称。 */
  sortBy: (label: string) => string
  /** 列宽调整手柄无障碍名称。 */
  resizeColumn: (label: string) => string
  /** 展开行按钮无障碍名称。 */
  expandRow: (index: number) => string
  /** 收起行按钮无障碍名称。 */
  collapseRow: (index: number) => string
}

/** 选择器文案。 */
export interface FitSelectLocaleMessages {
  /** 占位文本。 */
  placeholder: string
  /** 无选项数据提示。 */
  noData: string
  /** 搜索无匹配提示。 */
  noMatch: string
  /** 清空按钮无障碍名称。 */
  clear: string
  /** 多选标签移除按钮无障碍名称。 */
  removeTag: (label: string) => string
  /** 浮层加载态文案。 */
  loading: string
  /** 请求错误态默认文案。 */
  error: string
  /** 错误态重试按钮文案。 */
  retry: string
  /** 多选标签折叠隐藏项提示（数量 + 隐藏标签文案）。 */
  hiddenTags: (count: number, labels: string) => string
}

/** 表单校验文案。 */
export interface FitFormLocaleMessages {
  /** 必填校验失败文案。 */
  required: string
  /** 自定义校验默认失败文案。 */
  validateFailed: string
  /** 内置类型校验失败文案。 */
  type: Record<FitFormRuleType, string>
  /** 数值下限校验失败文案。 */
  minNumber: (min: number) => string
  /** 长度下限校验失败文案。 */
  minLength: (min: number) => string
  /** 数值上限校验失败文案。 */
  maxNumber: (max: number) => string
  /** 长度上限校验失败文案。 */
  maxLength: (max: number) => string
  /** 精确长度校验失败文案。 */
  len: (len: number) => string
  /** 正则校验失败文案。 */
  pattern: string
}

/** 对话框文案。 */
export interface FitDialogLocaleMessages {
  /** 关闭按钮无障碍名称。 */
  close: string
  /** 取消按钮文案。 */
  cancel: string
  /** 确认按钮文案。 */
  confirm: string
}

/** 抽屉文案。 */
export interface FitDrawerLocaleMessages {
  /** 关闭按钮无障碍名称与默认 footer 文案。 */
  close: string
}

/** 空状态文案。 */
export interface FitEmptyLocaleMessages {
  /** 默认描述文案。 */
  description: string
}

/** 加载状态文案。 */
export interface FitLoadingLocaleMessages {
  /** 无可见文案时的无障碍名称。 */
  text: string
}

/** 提示文案。 */
export interface FitAlertLocaleMessages {
  /** 关闭按钮无障碍名称。 */
  close: string
}

/** 消息文案。 */
export interface FitMessageLocaleMessages {
  /** 关闭按钮无障碍名称。 */
  close: string
}

/** 通知文案。 */
export interface FitNotificationLocaleMessages {
  /** 关闭按钮无障碍名称。 */
  close: string
}

/** 标签文案。 */
export interface FitTagLocaleMessages {
  /** 关闭按钮无障碍名称。 */
  close: string
}

/** 输入框文案。 */
export interface FitInputLocaleMessages {
  /** 清空按钮无障碍名称。 */
  clear: string
  /** 显示密码按钮无障碍名称。 */
  showPassword: string
  /** 隐藏密码按钮无障碍名称。 */
  hidePassword: string
}

/** 数字输入框文案。 */
export interface FitInputNumberLocaleMessages {
  /** 减少按钮无障碍名称。 */
  decrease: string
  /** 增加按钮无障碍名称。 */
  increase: string
}

/** 标签页文案。 */
export interface FitTabsLocaleMessages {
  /** tablist 无障碍名称。 */
  ariaLabel: string
  /** 新增标签页按钮无障碍名称。 */
  add: string
}

/** 菜单文案。 */
export interface FitMenuLocaleMessages {
  /** nav 无障碍名称。 */
  ariaLabel: string
}

/** 进度条文案。 */
export interface FitProgressLocaleMessages {
  /** 进度条无障碍名称。 */
  ariaLabel: string
}

/** 面包屑文案。 */
export interface FitBreadcrumbLocaleMessages {
  /** nav 无障碍名称。 */
  ariaLabel: string
}

/** 日期选择器文案。 */
export interface FitDatePickerLocaleMessages {
  /** 占位文本。 */
  placeholder: string
  /** 清空按钮无障碍名称。 */
  clear: string
  /** 上一月按钮无障碍名称。 */
  prevMonth: string
  /** 下一月按钮无障碍名称。 */
  nextMonth: string
  /** 浮层对话框无障碍名称。 */
  dialogLabel: string
  /** 月份标题（如 2026年12月 / December 2026）。 */
  monthLabel: (year: number, month: number) => string
  /** 日期按钮无障碍名称（如 2026年12月1日 / 12/1/2026）。 */
  dayLabel: (year: number, month: number, day: number) => string
  /** 星期标题（周一起始，7 项）。 */
  weekdays: string[]
}

/** 日期区间选择器文案。 */
export interface FitDateRangePickerLocaleMessages {
  /** 占位文本。 */
  placeholder: string
  /** 清空按钮无障碍名称。 */
  clear: string
  /** 上一月按钮无障碍名称。 */
  prevMonth: string
  /** 下一月按钮无障碍名称。 */
  nextMonth: string
  /** 浮层对话框无障碍名称。 */
  dialogLabel: string
  /** 起止日期显示分隔符（如 至 / to）。 */
  separator: string
  /** 月份标题（如 2026年12月 / December 2026）。 */
  monthLabel: (year: number, month: number) => string
  /** 日期按钮无障碍名称（如 2026年12月1日 / 12/1/2026）。 */
  dayLabel: (year: number, month: number, day: number) => string
  /** 星期标题（周一起始，7 项）。 */
  weekdays: string[]
}

/** 时间选择器文案。 */
export interface FitTimePickerLocaleMessages {
  /** 占位文本。 */
  placeholder: string
  /** 清空按钮无障碍名称。 */
  clear: string
  /** 浮层对话框无障碍名称。 */
  dialogLabel: string
  /** 小时列无障碍名称。 */
  hourLabel: string
  /** 分钟列无障碍名称。 */
  minuteLabel: string
  /** 秒列无障碍名称。 */
  secondLabel: string
}

/** 文件上传文案。 */
export interface FitUploadLocaleMessages {
  /** 根区域无障碍名称。 */
  ariaLabel: string
  /** 选择文件按钮文案。 */
  selectFile: string
  /** 拖拽区主文案。 */
  dropText: string
  /** 拖拽区提示文案。 */
  dropHint: string
  /** 移除文件按钮无障碍名称。 */
  remove: (name: string) => string
  /** 取消上传按钮无障碍名称。 */
  cancel: (name: string) => string
  /** 重试上传按钮无障碍名称。 */
  retry: (name: string) => string
  /** 上传进度条无障碍名称。 */
  progressLabel: (name: string) => string
  /** 待上传状态文案。 */
  ready: string
  /** 上传中状态文案。 */
  uploading: string
  /** 上传成功状态文案。 */
  success: string
  /** 上传失败状态文案。 */
  error: string
  /** 已取消状态文案。 */
  cancelled: string
}

/** 代码块文案。 */
export interface FitCodeBlockLocaleMessages {
  /** 默认标题。 */
  title: string
  /** 复制按钮无障碍名称。 */
  copy: string
  /** 复制成功反馈。 */
  copied: string
  /** 复制失败反馈。 */
  copyFailed: string
}

/** FitUI 组件文案字典（按组件分组，函数项用于插值）。 */
export interface FitLocaleMessages {
  pagination: FitPaginationLocaleMessages
  table: FitTableLocaleMessages
  select: FitSelectLocaleMessages
  form: FitFormLocaleMessages
  dialog: FitDialogLocaleMessages
  drawer: FitDrawerLocaleMessages
  empty: FitEmptyLocaleMessages
  loading: FitLoadingLocaleMessages
  alert: FitAlertLocaleMessages
  message: FitMessageLocaleMessages
  notification: FitNotificationLocaleMessages
  tag: FitTagLocaleMessages
  input: FitInputLocaleMessages
  inputNumber: FitInputNumberLocaleMessages
  tabs: FitTabsLocaleMessages
  menu: FitMenuLocaleMessages
  progress: FitProgressLocaleMessages
  breadcrumb: FitBreadcrumbLocaleMessages
  codeBlock: FitCodeBlockLocaleMessages
  datePicker: FitDatePickerLocaleMessages
  dateRangePicker: FitDateRangePickerLocaleMessages
  timePicker: FitTimePickerLocaleMessages
  upload: FitUploadLocaleMessages
}

const EN_MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const

/** 简体中文文案（默认语言）。 */
export const zhCNLocaleMessages: FitLocaleMessages = {
  pagination: {
    ariaLabel: '分页',
    total: (total) => `共 ${total} 条`,
    prev: '上一页',
    next: '下一页',
    page: (page) => `第 ${page} 页`,
    jumperPrefix: '前往',
    jumperSuffix: '页',
    jumperLabel: '前往页码',
    sizesLabel: '每页条数',
    sizeOption: (size) => `${size} 条/页`,
  },
  table: {
    empty: '暂无数据',
    sum: '合计',
    selectAll: '全选',
    selectRow: (index) => `选择第 ${index} 行`,
    sortBy: (label) => `按${label}排序`,
    resizeColumn: (label) => `调整${label}列宽`,
    expandRow: (index) => `展开第 ${index} 行`,
    collapseRow: (index) => `收起第 ${index} 行`,
  },
  select: {
    placeholder: '请选择',
    noData: '暂无数据',
    noMatch: '无匹配数据',
    clear: '清空',
    removeTag: (label) => `移除 ${label}`,
    loading: '加载中…',
    error: '加载失败',
    retry: '重试',
    hiddenTags: (count, labels) => `还有 ${count} 项未显示：${labels}`,
  },
  form: {
    required: '此字段为必填项',
    validateFailed: '校验未通过',
    type: {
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
    },
    minNumber: (min) => `不能小于 ${min}`,
    minLength: (min) => `长度不能少于 ${min}`,
    maxNumber: (max) => `不能大于 ${max}`,
    maxLength: (max) => `长度不能超过 ${max}`,
    len: (len) => `长度应为 ${len}`,
    pattern: '格式不正确',
  },
  dialog: { close: '关闭', cancel: '取消', confirm: '确定' },
  drawer: { close: '关闭' },
  empty: { description: '暂无数据' },
  loading: { text: '加载中' },
  alert: { close: '关闭提示' },
  message: { close: '关闭消息' },
  notification: { close: '关闭通知' },
  tag: { close: '关闭标签' },
  input: { clear: '清空', showPassword: '显示密码', hidePassword: '隐藏密码' },
  inputNumber: { decrease: '减少', increase: '增加' },
  tabs: { ariaLabel: '标签页', add: '新增标签页' },
  menu: { ariaLabel: '导航菜单' },
  progress: { ariaLabel: '进度' },
  breadcrumb: { ariaLabel: '面包屑' },
  codeBlock: {
    title: '代码示例',
    copy: '复制代码',
    copied: '已复制',
    copyFailed: '复制失败',
  },
  datePicker: {
    placeholder: '请选择日期',
    clear: '清空',
    prevMonth: '上一月',
    nextMonth: '下一月',
    dialogLabel: '选择日期',
    monthLabel: (year, month) => `${year}年${month}月`,
    dayLabel: (year, month, day) => `${year}年${month}月${day}日`,
    weekdays: ['一', '二', '三', '四', '五', '六', '日'],
  },
  dateRangePicker: {
    placeholder: '请选择日期范围',
    clear: '清空',
    prevMonth: '上一月',
    nextMonth: '下一月',
    dialogLabel: '选择日期范围',
    separator: '至',
    monthLabel: (year, month) => `${year}年${month}月`,
    dayLabel: (year, month, day) => `${year}年${month}月${day}日`,
    weekdays: ['一', '二', '三', '四', '五', '六', '日'],
  },
  timePicker: {
    placeholder: '请选择时间',
    clear: '清空',
    dialogLabel: '选择时间',
    hourLabel: '时',
    minuteLabel: '分',
    secondLabel: '秒',
  },
  upload: {
    ariaLabel: '文件上传',
    selectFile: '选择文件',
    dropText: '将文件拖到此处，或点击选择',
    dropHint: '支持拖拽上传',
    remove: (name) => `移除 ${name}`,
    cancel: (name) => `取消上传 ${name}`,
    retry: (name) => `重试上传 ${name}`,
    progressLabel: (name) => `上传进度：${name}`,
    ready: '待上传',
    uploading: '上传中',
    success: '上传成功',
    error: '上传失败',
    cancelled: '已取消',
  },
}

/** 美式英文文案。 */
export const enUSLocaleMessages: FitLocaleMessages = {
  pagination: {
    ariaLabel: 'Pagination',
    total: (total) => `Total ${total} ${total === 1 ? 'item' : 'items'}`,
    prev: 'Previous page',
    next: 'Next page',
    page: (page) => `Page ${page}`,
    jumperPrefix: 'Go to',
    jumperSuffix: 'page',
    jumperLabel: 'Go to page',
    sizesLabel: 'Items per page',
    sizeOption: (size) => `${size} / page`,
  },
  table: {
    empty: 'No data',
    sum: 'Total',
    selectAll: 'Select all',
    selectRow: (index) => `Select row ${index}`,
    sortBy: (label) => `Sort by ${label}`,
    resizeColumn: (label) => `Resize ${label} column`,
    expandRow: (index) => `Expand row ${index}`,
    collapseRow: (index) => `Collapse row ${index}`,
  },
  select: {
    placeholder: 'Please select',
    noData: 'No data',
    noMatch: 'No matching data',
    clear: 'Clear',
    removeTag: (label) => `Remove ${label}`,
    loading: 'Loading…',
    error: 'Failed to load',
    retry: 'Retry',
    hiddenTags: (count, labels) => `${count} more selected: ${labels}`,
  },
  form: {
    required: 'This field is required',
    validateFailed: 'Validation failed',
    type: {
      string: 'Must be a string',
      number: 'Must be a number',
      boolean: 'Must be a boolean',
      integer: 'Must be an integer',
      float: 'Must be a decimal number',
      array: 'Must be an array',
      object: 'Must be an object',
      date: 'Must be a date',
      url: 'Must be a valid URL',
      email: 'Must be a valid email address',
      regexp: 'Must be a regular expression',
      method: 'Must be a function',
    },
    minNumber: (min) => `Must be at least ${min}`,
    minLength: (min) => `Must be at least ${min} characters`,
    maxNumber: (max) => `Must be at most ${max}`,
    maxLength: (max) => `Must be at most ${max} characters`,
    len: (len) => `Must be exactly ${len} characters`,
    pattern: 'Invalid format',
  },
  dialog: { close: 'Close', cancel: 'Cancel', confirm: 'Confirm' },
  drawer: { close: 'Close' },
  empty: { description: 'No data' },
  loading: { text: 'Loading' },
  alert: { close: 'Close alert' },
  message: { close: 'Close message' },
  notification: { close: 'Close notification' },
  tag: { close: 'Close tag' },
  input: { clear: 'Clear', showPassword: 'Show password', hidePassword: 'Hide password' },
  inputNumber: { decrease: 'Decrease', increase: 'Increase' },
  tabs: { ariaLabel: 'Tabs', add: 'Add tab' },
  menu: { ariaLabel: 'Navigation menu' },
  progress: { ariaLabel: 'Progress' },
  breadcrumb: { ariaLabel: 'Breadcrumb' },
  codeBlock: {
    title: 'Code example',
    copy: 'Copy code',
    copied: 'Copied',
    copyFailed: 'Copy failed',
  },
  datePicker: {
    placeholder: 'Select date',
    clear: 'Clear',
    prevMonth: 'Previous month',
    nextMonth: 'Next month',
    dialogLabel: 'Choose date',
    monthLabel: (year, month) => `${EN_MONTH_NAMES[month - 1] ?? month} ${year}`,
    dayLabel: (year, month, day) => `${month}/${day}/${year}`,
    weekdays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  },
  dateRangePicker: {
    placeholder: 'Select date range',
    clear: 'Clear',
    prevMonth: 'Previous month',
    nextMonth: 'Next month',
    dialogLabel: 'Choose date range',
    separator: 'to',
    monthLabel: (year, month) => `${EN_MONTH_NAMES[month - 1] ?? month} ${year}`,
    dayLabel: (year, month, day) => `${month}/${day}/${year}`,
    weekdays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  },
  timePicker: {
    placeholder: 'Select time',
    clear: 'Clear',
    dialogLabel: 'Choose time',
    hourLabel: 'Hour',
    minuteLabel: 'Minute',
    secondLabel: 'Second',
  },
  upload: {
    ariaLabel: 'File upload',
    selectFile: 'Choose file',
    dropText: 'Drop files here or click to select',
    dropHint: 'Drag and drop supported',
    remove: (name) => `Remove ${name}`,
    cancel: (name) => `Cancel upload ${name}`,
    retry: (name) => `Retry upload ${name}`,
    progressLabel: (name) => `Upload progress: ${name}`,
    ready: 'Ready',
    uploading: 'Uploading',
    success: 'Uploaded',
    error: 'Upload failed',
    cancelled: 'Cancelled',
  },
}

/** 内置语言文案字典映射。 */
export const fitLocaleMessages: Record<FitLocale, FitLocaleMessages> = {
  'zh-CN': zhCNLocaleMessages,
  'en-US': enUSLocaleMessages,
}

/** 解析语言标记：仅识别内置语言，其余（含空串/非法值）回退 zh-CN。 */
export function resolveFitLocale(locale?: string): FitLocale {
  return locale === 'en-US' ? 'en-US' : 'zh-CN'
}

/** 按语言标记取文案字典，未识别语言回退 zh-CN。 */
export function getFitLocaleMessages(locale?: string): FitLocaleMessages {
  return fitLocaleMessages[resolveFitLocale(locale)]
}
