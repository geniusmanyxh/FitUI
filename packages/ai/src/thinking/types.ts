/** 思考过程状态：等待 / 进行中 / 已完成 / 失败。 */
export type FitAiThinkingStatus = 'pending' | 'running' | 'done' | 'error'

/** 思考步骤（业务提供的公开进度条目，不包含隐藏推理内容）。 */
export interface FitAiThinkingStep {
  /** 唯一标识。 */
  id: string
  /** 步骤文案（纯文本渲染）。 */
  label: string
  /** 步骤状态，缺省继承组件状态。 */
  status?: FitAiThinkingStatus
}

/** FitAiThinking 属性（展示业务提供的公开思考进度与摘要，不请求模型、不暴露隐藏推理内容）。 */
export interface FitAiThinkingProps {
  /** 标题，默认语言字典（zh-CN：「思考过程」/ en-US：Thinking）。 */
  title?: string
  /** 公开摘要文本（纯文本渲染，保留换行）；与 steps 均为空时仅渲染最小头部。 */
  content?: string
  /** 公开步骤列表（纯文本渲染，状态图标与文案并存）。 */
  steps?: FitAiThinkingStep[]
  /** 整体状态（pending/running/done/error），默认 'done'。 */
  status?: FitAiThinkingStatus
  /** 是否展开（受控，支持 v-model:open）；未提供时 running 默认展开、其余默认收起，用户点击后由内部接管。 */
  open?: boolean
  /** 用时（毫秒，可选；负数与非有限值不展示）。 */
  duration?: number
}
