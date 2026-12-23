// 由 @fit-internal/generators 生成，禁止手改。

import type { App } from 'vue'
import './style'
import { FitButton, FitButtonGroup } from './button/index'
import { FitCard } from './card/index'
import { FitConfigProvider } from './config-provider/index'
import { FitDivider } from './divider/index'
import { FitEmpty } from './empty/index'
import { FitIcon, registerIcons, getRegisteredIcon } from './icon/index'
import { FitResult } from './result/index'
import { FitSkeleton, FitSkeletonItem } from './skeleton/index'

export * from './index'

export function install(app: App): void {
  app.component('FitButton', FitButton)
  app.component('FitButtonGroup', FitButtonGroup)
  app.component('FitCard', FitCard)
  app.component('FitConfigProvider', FitConfigProvider)
  app.component('FitDivider', FitDivider)
  app.component('FitEmpty', FitEmpty)
  app.component('FitIcon', FitIcon)
  app.component('registerIcons', registerIcons)
  app.component('getRegisteredIcon', getRegisteredIcon)
  app.component('FitResult', FitResult)
  app.component('FitSkeleton', FitSkeleton)
  app.component('FitSkeletonItem', FitSkeletonItem)
}

export default { install }
