// 由 @fit-internal/generators 生成，禁止手改。

import type { App } from 'vue'
import './style'
import { FitAiBubble } from './bubble/index'
import { FitAiBubbleList } from './bubble-list/index'
import { FitAiChat, FitAiConfigProvider } from './chat/index'
import { FitAiMarkdown } from './markdown/index'
import { FitAiPrompts } from './prompts/index'
import { FitAiSender } from './sender/index'

export * from './index'

export function install(app: App): void {
  app.component('FitAiBubble', FitAiBubble)
  app.component('FitAiBubbleList', FitAiBubbleList)
  app.component('FitAiChat', FitAiChat)
  app.component('FitAiConfigProvider', FitAiConfigProvider)
  app.component('FitAiMarkdown', FitAiMarkdown)
  app.component('FitAiPrompts', FitAiPrompts)
  app.component('FitAiSender', FitAiSender)
}

export default { install }
