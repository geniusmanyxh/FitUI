// 由 @fit-internal/generators 生成，禁止手改。

import type { App } from 'vue'
import './style'
import { FitAiPrompts } from './prompts/index'
import { FitAiSender } from './sender/index'

export * from './index'

export function install(app: App): void {
  app.component('FitAiPrompts', FitAiPrompts)
  app.component('FitAiSender', FitAiSender)
}

export default { install }
