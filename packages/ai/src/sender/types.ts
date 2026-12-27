/** 尺寸档位（与全局 FitSize 对齐；公开类型禁引用内部包，ADR-006 §2）。 */
export type FitAiSenderSize = 'sm' | 'md' | 'lg'

/** 自适应高度配置。 */
export interface FitAiSenderAutosize {
  /** 最小行数，默认 1。 */
  minRows?: number
  /** 最大行数：超出后固定高度并出现纵向滚动，默认 6。 */
  maxRows?: number
}

/** FitAiSender 属性（size 继承 ConfigProvider；受控组件，模型请求由业务负责）。 */
export interface FitAiSenderProps {
  /** 输入文本（受控 v-model）。 */
  modelValue?: string
  /** 占位文本。 */
  placeholder?: string
  /** 禁用：原生 disabled，发送/停止一并禁用。 */
  disabled?: boolean
  /** 发送中（受控）：true 显示停止按钮（emit stop），false 显示发送按钮（emit submit）。 */
  loading?: boolean
  /** 尺寸档位（sm/md/lg），默认 md（可继承 ConfigProvider）。 */
  size?: FitAiSenderSize
  /** 自适应高度：true 或 { minRows, maxRows }；false 固定 2 行，默认 true。 */
  autosize?: boolean | FitAiSenderAutosize
  /** 最大输入长度（原生 maxlength 硬限制）。 */
  maxlength?: number
  /** 可访问名称：经隐藏 label 元素 for 关联 textarea，默认语言字典（zh-CN：「消息输入」/ en-US：Message input）。 */
  label?: string
  /** 原生 textarea id；缺省生成稳定 id（fit-ai-sender-N，禁实例 UID）。 */
  id?: string
  /** 错误信息：role=alert 播报 + aria-invalid/aria-describedby 接线。 */
  error?: string
}
