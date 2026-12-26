// 共享响应式状态：与 v2 scenarios/state.ts 同构（模块级 ref 驱动更新路径）。
import { ref } from 'vue'

export const buttonLoading = ref(false)
export const inputValue = ref('')
export const dialogOpen = ref(false)
