// E03 专项场景：Form 100 字段共享状态（校验与局部更新）。
import { reactive, ref } from 'vue'
import type { FitFormRule } from '../../../../packages/ui/src/form/types'

export const FORM_FIELD_COUNT = 100
export const formModel = reactive<Record<string, string>>({})
export const formResult = ref('')
export const formRules: Record<string, FitFormRule[]> = {}

for (let i = 0; i < FORM_FIELD_COUNT; i++) {
  const key = `field${i}`
  formModel[key] = ''
  formRules[key] = [
    { required: true, message: `${key} 必填`, trigger: 'change' },
    { min: 3, message: `${key} 至少 3 个字符`, trigger: 'change' },
  ]
}

/** 重置 100 字段模型：valid 全部合法；mixed 偶数下标为空（50 个必填错误）。 */
export function resetFormModel(mode: 'valid' | 'mixed'): void {
  for (let i = 0; i < FORM_FIELD_COUNT; i++) {
    const key = `field${i}`
    formModel[key] = mode === 'valid' || i % 2 === 1 ? `值-${i + 1}` : ''
  }
  formResult.value = ''
}

let validationDone: (() => void) | null = null

export function waitForFormValidation(): Promise<void> {
  return new Promise((resolve) => {
    validationDone = resolve
  })
}

export function notifyFormValidationDone(): void {
  validationDone?.()
  validationDone = null
}
