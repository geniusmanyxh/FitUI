// 由 @fit-internal/generators 生成，禁止手改。

import type { App } from 'vue'
import './style'
import { FitAiActions } from './actions/index'
import { FitAiAttachments } from './attachments/index'
import { FitAiBubble } from './bubble/index'
import { FitAiBubbleList } from './bubble-list/index'
import { FitAiChat, FitAiConfigProvider } from './chat/index'
import { FitAiConversations } from './conversations/index'
import { FitAiMarkdown } from './markdown/index'
import { FitAiPrompts } from './prompts/index'
import { FitAiSender } from './sender/index'
import { FitAiSources } from './sources/index'
import { FitAiSuggestion } from './suggestion/index'
import { FitAiThinking } from './thinking/index'
import { FitAiToolCall } from './tool-call/index'
import { FitAiWelcome } from './welcome/index'

export * from './index'

export function install(app: App): void {
  app.component('FitAiActions', FitAiActions)
  app.component('FitAiAttachments', FitAiAttachments)
  app.component('FitAiBubble', FitAiBubble)
  app.component('FitAiBubbleList', FitAiBubbleList)
  app.component('FitAiChat', FitAiChat)
  app.component('FitAiConfigProvider', FitAiConfigProvider)
  app.component('FitAiConversations', FitAiConversations)
  app.component('FitAiMarkdown', FitAiMarkdown)
  app.component('FitAiPrompts', FitAiPrompts)
  app.component('FitAiSender', FitAiSender)
  app.component('FitAiSources', FitAiSources)
  app.component('FitAiSuggestion', FitAiSuggestion)
  app.component('FitAiThinking', FitAiThinking)
  app.component('FitAiToolCall', FitAiToolCall)
  app.component('FitAiWelcome', FitAiWelcome)
}

export default { install }
