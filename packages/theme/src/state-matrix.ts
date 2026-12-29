/**
 * FitUI 2.0 组件状态展示矩阵（共享数据源）。
 * 文档页（apps/docs/theme/states.md + StateMatrix.vue）、主题编辑器状态预览与
 * 视觉回归 spec（tests/visual/components/e05-state-matrix.spec.ts）共同消费本模块，
 * 保证状态清单、标签与单元格标识只有一份事实源。
 */

/** 状态键：默认 + 任务卡要求的七种交互状态。 */
export type FitStateKey =
  | 'default'
  | 'hover'
  | 'active'
  | 'focus'
  | 'disabled'
  | 'loading'
  | 'readonly'
  | 'error'

/** 状态定义（标签与说明用于文档矩阵表头与主题编辑器预览）。 */
export interface FitStateDefinition {
  /** 状态键。 */
  key: FitStateKey
  /** 中文标签。 */
  label: string
  /** 状态说明。 */
  description: string
}

/** 组件状态矩阵行定义。 */
export interface FitStateMatrixComponent {
  /** 组件标识（kebab-case，与组件目录一致；AI 组件带 ai- 前缀）。 */
  id: string
  /** 组件名（PascalCase）。 */
  name: string
  /** 中文标题。 */
  title: string
  /** 该组件支持的状态集合（含 default）。 */
  states: FitStateKey[]
  /** 实现说明（可选）。 */
  note?: string
}

/** 八种状态定义（固定顺序：default → hover → active → focus → disabled → loading → readonly → error）。 */
export const FIT_STATE_MATRIX_STATES: readonly FitStateDefinition[] = [
  { key: 'default', label: '默认', description: '常态外观，未交互、无校验错误。' },
  { key: 'hover', label: '悬停', description: '指针悬停时的边框 / 背景 / 前景反馈。' },
  { key: 'active', label: '激活', description: '按下或选中时的强调反馈。' },
  { key: 'focus', label: '聚焦', description: '键盘焦点可见（2px 焦点环，外偏移 2px）。' },
  { key: 'disabled', label: '禁用', description: '不可交互，降低透明度并阻断事件。' },
  { key: 'loading', label: '加载', description: '异步处理中，显示进度指示并阻断重复操作。' },
  { key: 'readonly', label: '只读', description: '保持可聚焦但不可修改，视觉弱化。' },
  { key: 'error', label: '错误', description: '校验失败：危险色边框 / 文本与错误提示。' },
] as const

/** 组件状态矩阵（覆盖主要交互组件与 AI 组件）。 */
export const FIT_STATE_MATRIX_COMPONENTS: readonly FitStateMatrixComponent[] = [
  {
    id: 'button',
    name: 'FitButton',
    title: 'Button 按钮',
    states: ['default', 'hover', 'active', 'focus', 'disabled', 'loading'],
  },
  {
    id: 'input',
    name: 'FitInput',
    title: 'Input 输入框',
    states: ['default', 'hover', 'focus', 'disabled', 'readonly', 'error'],
  },
  {
    id: 'input-number',
    name: 'FitInputNumber',
    title: 'InputNumber 数字输入框',
    states: ['default', 'hover', 'focus', 'disabled', 'readonly', 'error'],
  },
  {
    id: 'textarea',
    name: 'FitTextarea',
    title: 'Textarea 文本域',
    states: ['default', 'hover', 'focus', 'disabled', 'readonly', 'error'],
  },
  {
    id: 'select',
    name: 'FitSelect',
    title: 'Select 选择器',
    states: ['default', 'hover', 'focus', 'disabled', 'error'],
    note: '选项支持悬停 / 选中 / 禁用；浮层经 Teleport 继承主题与品牌色。',
  },
  {
    id: 'checkbox',
    name: 'FitCheckbox',
    title: 'Checkbox 复选框',
    states: ['default', 'hover', 'active', 'focus', 'disabled', 'readonly', 'error'],
  },
  {
    id: 'radio',
    name: 'FitRadio',
    title: 'Radio 单选框',
    states: ['default', 'hover', 'active', 'focus', 'disabled', 'readonly', 'error'],
  },
  {
    id: 'switch',
    name: 'FitSwitch',
    title: 'Switch 开关',
    states: ['default', 'hover', 'active', 'focus', 'disabled', 'loading', 'readonly', 'error'],
  },
  {
    id: 'form',
    name: 'FitForm',
    title: 'Form 表单',
    states: ['default', 'disabled', 'error'],
    note: '禁用经上下文传递给控件；错误态标签与提示使用危险色。',
  },
  {
    id: 'table',
    name: 'FitTable',
    title: 'Table 表格',
    states: ['default', 'hover', 'focus', 'loading'],
    note: '行悬停 / 当前行高亮；加载态经 FitLoading 遮罩。',
  },
  {
    id: 'pagination',
    name: 'FitPagination',
    title: 'Pagination 分页',
    states: ['default', 'hover', 'active', 'focus', 'disabled'],
  },
  {
    id: 'tabs',
    name: 'FitTabs',
    title: 'Tabs 标签页',
    states: ['default', 'hover', 'active', 'focus', 'disabled'],
  },
  {
    id: 'menu',
    name: 'FitMenu',
    title: 'Menu 导航菜单',
    states: ['default', 'hover', 'active', 'focus', 'disabled'],
  },
  {
    id: 'dialog',
    name: 'FitDialog',
    title: 'Dialog 对话框',
    states: ['default', 'focus'],
    note: '遮罩 / 阴影走语义令牌；Teleport 浮层继承主题与品牌色。',
  },
  {
    id: 'drawer',
    name: 'FitDrawer',
    title: 'Drawer 抽屉',
    states: ['default', 'focus'],
  },
  {
    id: 'tooltip',
    name: 'FitTooltip',
    title: 'Tooltip 文字提示',
    states: ['default', 'hover', 'focus'],
  },
  {
    id: 'popover',
    name: 'FitPopover',
    title: 'Popover 气泡卡片',
    states: ['default', 'hover', 'focus'],
  },
  {
    id: 'dropdown',
    name: 'FitDropdown',
    title: 'Dropdown 下拉菜单',
    states: ['default', 'hover', 'active', 'focus', 'disabled'],
  },
  {
    id: 'alert',
    name: 'FitAlert',
    title: 'Alert 警告提示',
    states: ['default', 'hover', 'active', 'focus'],
  },
  {
    id: 'message',
    name: 'FitMessage',
    title: 'Message 全局消息',
    states: ['default', 'hover', 'active', 'focus'],
  },
  {
    id: 'notification',
    name: 'FitNotification',
    title: 'Notification 通知',
    states: ['default', 'hover', 'active', 'focus'],
  },
  {
    id: 'ai-sender',
    name: 'FitAiSender',
    title: 'AI Sender 输入发送',
    states: ['default', 'hover', 'focus', 'disabled', 'loading', 'error'],
  },
  {
    id: 'ai-prompts',
    name: 'FitAiPrompts',
    title: 'AI Prompts 提示词',
    states: ['default', 'hover', 'active', 'focus', 'disabled'],
  },
  {
    id: 'ai-bubble',
    name: 'FitAiBubble',
    title: 'AI Bubble 消息气泡',
    states: ['default', 'loading', 'error'],
    note: 'pending 占位 / streaming 光标 / error / cancelled 状态。',
  },
  {
    id: 'ai-chat',
    name: 'FitAiChat',
    title: 'AI Chat 会话布局',
    states: ['default', 'loading'],
    note: 'loading 透传至 Sender（停止按钮 + 生成中播报）。',
  },
] as const

/** 按组件 id 查询矩阵行。 */
export function getStateMatrixComponent(id: string): FitStateMatrixComponent | undefined {
  return FIT_STATE_MATRIX_COMPONENTS.find((component) => component.id === id)
}

/** 查询组件支持的状态键列表（未知组件返回空数组）。 */
export function getStateMatrixStatesFor(id: string): FitStateKey[] {
  return getStateMatrixComponent(id)?.states ?? []
}

/** 生成矩阵单元格稳定标识（文档页 / 视觉回归 / e2e 共用）。 */
export function getStateMatrixCellId(componentId: string, state: FitStateKey): string {
  return `state-matrix-${componentId}-${state}`
}
