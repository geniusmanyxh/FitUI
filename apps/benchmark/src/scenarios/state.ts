// 共享响应式状态：驱动状态更新类场景（Button 更新 / Input 受控 / Streaming / Dialog）。
// 经模块级 ref/reactive 驱动而非根组件 props 透传，保证 Vapor 下更新路径确定。
import { reactive, ref } from 'vue'
import type { FitAiMessage } from '../../../../packages/ai/src/types'

export const buttonLoading = ref(false)
export const inputValue = ref('')
export const dialogOpen = ref(false)
export const streamMessage = reactive<FitAiMessage>({
  id: 'stream-1',
  role: 'assistant',
  content: '',
  status: 'streaming',
})
export const markdownContent = ref('')
