// 由 @fit-internal/generators 生成，禁止手改。

import type { App } from 'vue'
import './style'
import { FitButton, FitButtonGroup } from './button/index'
import { FitConfigProvider } from './config-provider/index'
import { FitDivider } from './divider/index'
import { FitIcon, registerIcons, getRegisteredIcon } from './icon/index'

export * from './index'

export function install(app: App): void {
  app.component('FitButton', FitButton)
  app.component('FitButtonGroup', FitButtonGroup)
  app.component('FitConfigProvider', FitConfigProvider)
  app.component('FitDivider', FitDivider)
  app.component('FitIcon', FitIcon)
  app.component('registerIcons', registerIcons)
  app.component('getRegisteredIcon', getRegisteredIcon)
}

export default { install }
