/** 工具调用状态：等待 / 执行中 / 成功 / 失败。 */
export type FitAiToolCallStatus = 'pending' | 'running' | 'success' | 'error'

/** FitAiToolCall 属性（工具调用状态及结果展示：业务提供工具名、参数摘要、状态与结果摘要）。 */
export interface FitAiToolCallProps {
  /** 工具名称（必填；作为根节点无障碍名称与默认标题）。 */
  name: string
  /** 展示标题（可选；提供且与 name 不同时同时展示工具名标识）。 */
  title?: string
  /** 调用状态（pending/running/success/error），默认 'pending'。 */
  status?: FitAiToolCallStatus
  /** 参数文本（纯文本等宽渲染，禁止 HTML 注入）。 */
  arguments?: string
  /** 结果文本（纯文本等宽渲染，禁止 HTML 注入）。 */
  result?: string
  /** 错误文本（纯文本等宽渲染；status 为 error 时展示重试按钮）。 */
  error?: string
  /** 是否展开（受控，支持 v-model:open）；未提供时 error 默认展开、其余默认收起，用户点击后由内部接管。 */
  open?: boolean
}
