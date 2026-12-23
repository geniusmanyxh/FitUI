// 由 @fit-internal/generators 生成，禁止手改。

import type { App } from 'vue'
import './style'
import { FitAvatar } from './avatar/index'
import { FitBadge } from './badge/index'
import { FitButton, FitButtonGroup } from './button/index'
import { FitCard } from './card/index'
import { FitConfigProvider } from './config-provider/index'
import { FitDivider } from './divider/index'
import { FitEmpty } from './empty/index'
import { FitIcon, registerIcons, getRegisteredIcon } from './icon/index'
import { FitProgress } from './progress/index'
import { FitResult } from './result/index'
import { FitSkeleton, FitSkeletonItem } from './skeleton/index'
import { FitTag } from './tag/index'

export * from './index'

export function install(app: App): void {
  app.component('FitAvatar', FitAvatar)
  app.component('FitBadge', FitBadge)
  app.component('FitButton', FitButton)
  app.component('FitButtonGroup', FitButtonGroup)
  app.component('FitCard', FitCard)
  app.component('FitConfigProvider', FitConfigProvider)
  app.component('FitDivider', FitDivider)
  app.component('FitEmpty', FitEmpty)
  app.component('FitIcon', FitIcon)
  app.component('registerIcons', registerIcons)
  app.component('getRegisteredIcon', getRegisteredIcon)
  app.component('FitProgress', FitProgress)
  app.component('FitResult', FitResult)
  app.component('FitSkeleton', FitSkeleton)
  app.component('FitSkeletonItem', FitSkeletonItem)
  app.component('FitTag', FitTag)
}

export default { install }
