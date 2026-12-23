// 由 @fit-internal/generators 生成，禁止手改。

import type { App } from 'vue'
import './style'
import { FitConfigProvider } from './config-provider/index'

export * from './index'

export function install(app: App): void {
  app.component('FitConfigProvider', FitConfigProvider)
}

export default { install }
