import type { FitSize } from '@fit-internal/theme'
import type { FitFormStatus } from '../form/types'

/** 上传文件状态：待上传 / 上传中 / 上传成功 / 上传失败 / 已取消。 */
export type FitUploadStatus = 'ready' | 'uploading' | 'success' | 'error' | 'cancelled'

/** 上传文件条目（v-model 绑定值数组元素）。 */
export interface FitUploadFile {
  /** 文件唯一标识（组件生成或外部传入）。 */
  id: string
  /** 文件名。 */
  name: string
  /** 文件大小（字节）。 */
  size: number
  /** 上传状态。 */
  status: FitUploadStatus
  /** 上传进度（0-100）。 */
  progress: number
  /** 上传成功后的访问地址。 */
  url?: string
  /** 原始 File 对象（用于重试与上传）。 */
  raw?: File
}

/** 上传进度回调：传入 0-100 的百分比（越界自动钳制并取整）。 */
export type FitUploadProgressHandler = (percent: number) => void

/** 自定义上传方法：注入实际上传请求；signal 用于感知取消，onProgress 用于回报进度。 */
export type FitUploadRequest = (
  file: FitUploadFile,
  signal: AbortSignal,
  onProgress: FitUploadProgressHandler,
) => Promise<{ url?: string } | void>

/** 文件被拒绝的原因：类型不符 / 超出大小 / 超出数量 / 重复文件。 */
export type FitUploadRejectReason = 'type' | 'size' | 'count' | 'duplicate'

/** 被拒绝的文件信息（经 reject 事件回传）。 */
export interface FitUploadRejectedFile {
  /** 文件名。 */
  name: string
  /** 文件大小（字节）。 */
  size: number
  /** 拒绝原因。 */
  reason: FitUploadRejectReason
}

/** FitUpload 属性（size/disabled/status 依次继承 FormItem / ConfigProvider）。 */
export interface FitUploadProps {
  /** 接受的文件类型（原生 accept 语法，如 `image/*,.pdf`）；同时用于选择与拖拽过滤。 */
  accept?: string
  /** 是否允许多选，默认 false。 */
  multiple?: boolean
  /** 最大文件数量（列表总数上限），0 或不设置表示不限制。 */
  maxCount?: number
  /** 单文件最大体积（字节），不设置表示不限制。 */
  maxSize?: number
  /** 是否启用拖拽上传区域，默认 false。 */
  drag?: boolean
  /** 自定义上传方法：注入实际上传请求；未提供时文件保持 ready 状态，可调用 submit() 手动触发。 */
  upload?: FitUploadRequest
  /** 选择文件后自动上传（需提供 upload），默认 true。 */
  autoUpload?: boolean
  /** 禁用。 */
  disabled?: boolean
  /** 只读：可查看列表但不可选择、上传、取消、重试或移除。 */
  readonly?: boolean
  /** 尺寸档位（sm/md/lg），默认 md。 */
  size?: FitSize
  /** 校验状态：error/success/warning 边框着色。 */
  status?: FitFormStatus
  /** 提示文本（触发区下方）。 */
  tip?: string
  /** 原生表单字段名（渲染 hidden input，值为成功文件 URL 或文件名以逗号连接）。 */
  name?: string
  /** 触发按钮元素 id；缺省生成稳定 id（禁实例 UID）。 */
  id?: string
  /** 可访问名称（根区域 aria-label）。 */
  label?: string
  /** 必填语义：aria-required。 */
  required?: boolean
  /** 说明元素 id（aria-describedby，与 FormItem 错误 id 合并）。 */
  describedBy?: string
  /** 列表/状态变化时回报 FormItem 校验，默认 true。 */
  validateEvent?: boolean
}
