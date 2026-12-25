// 由 @fit-internal/generators 生成，禁止手改。

import type { App } from 'vue'
import './style'
import { FitAiBubble } from './bubble/index'
import { FitAiMarkdown } from './markdown/index'

export * from './index'

export function install(app: App): void {
  app.component('FitAiBubble', FitAiBubble)
  app.component('FitAiMarkdown', FitAiMarkdown)
}

export default { install }
