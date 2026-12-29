/**
 * FitUpload — 文件上传。
 * 受控 v-model（FitUploadFile[]）、文件选择/拖拽、数量/大小/类型限制、自定义上传方法、
 * 进度、取消、重试、移除与表单集成；取消信号经 AbortSignal 传递，卸载后禁止异步回写。
 */
import './style/index.css'

export { default as FitUpload } from './upload.vue'
export type {
  FitUploadFile,
  FitUploadProgressHandler,
  FitUploadProps,
  FitUploadRejectedFile,
  FitUploadRejectReason,
  FitUploadRequest,
  FitUploadStatus,
} from './types'
