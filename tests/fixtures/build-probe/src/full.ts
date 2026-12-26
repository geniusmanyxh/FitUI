// 由 @fit-internal/generators 生成，禁止手改。

import type { App } from 'vue'
import './style'
import { FitProbeA } from './probe-a/index'
import { FitProbeB } from './probe-b/index'
import { FitProbeC, FitProbeCRow } from './probe-c/index'

export * from './index'

export function install(app: App): void {
  app.component('FitProbeA', FitProbeA)
  app.component('FitProbeB', FitProbeB)
  app.component('FitProbeC', FitProbeC)
  app.component('FitProbeCRow', FitProbeCRow)
}

export default { install }
