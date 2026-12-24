// 由 @fit-internal/generators 生成，禁止手改。

import type { App } from 'vue'
import './style'
import { FitAlert } from './alert/index'
import { FitAvatar } from './avatar/index'
import { FitBadge } from './badge/index'
import { FitButton, FitButtonGroup } from './button/index'
import { FitCard } from './card/index'
import { FitCheckbox, FitCheckboxGroup } from './checkbox/index'
import { FitConfigProvider } from './config-provider/index'
import { FitDivider } from './divider/index'
import { FitEmpty } from './empty/index'
import { FitForm, FitFormItem } from './form/index'
import { FitIcon, registerIcons, getRegisteredIcon } from './icon/index'
import { FitMessage, FitMessageHost, useMessage } from './message/index'
import { FitNotification, FitNotificationHost, useNotification } from './notification/index'
import { FitProgress } from './progress/index'
import { FitRadio, FitRadioGroup } from './radio/index'
import { FitResult } from './result/index'
import { FitSkeleton, FitSkeletonItem } from './skeleton/index'
import { FitSwitch } from './switch/index'
import { FitTag } from './tag/index'

export * from './index'

export function install(app: App): void {
  app.component('FitAlert', FitAlert)
  app.component('FitAvatar', FitAvatar)
  app.component('FitBadge', FitBadge)
  app.component('FitButton', FitButton)
  app.component('FitButtonGroup', FitButtonGroup)
  app.component('FitCard', FitCard)
  app.component('FitCheckbox', FitCheckbox)
  app.component('FitCheckboxGroup', FitCheckboxGroup)
  app.component('FitConfigProvider', FitConfigProvider)
  app.component('FitDivider', FitDivider)
  app.component('FitEmpty', FitEmpty)
  app.component('FitForm', FitForm)
  app.component('FitFormItem', FitFormItem)
  app.component('FitIcon', FitIcon)
  app.component('registerIcons', registerIcons)
  app.component('getRegisteredIcon', getRegisteredIcon)
  app.component('FitMessage', FitMessage)
  app.component('FitMessageHost', FitMessageHost)
  app.component('useMessage', useMessage)
  app.component('FitNotification', FitNotification)
  app.component('FitNotificationHost', FitNotificationHost)
  app.component('useNotification', useNotification)
  app.component('FitProgress', FitProgress)
  app.component('FitRadio', FitRadio)
  app.component('FitRadioGroup', FitRadioGroup)
  app.component('FitResult', FitResult)
  app.component('FitSkeleton', FitSkeleton)
  app.component('FitSkeletonItem', FitSkeletonItem)
  app.component('FitSwitch', FitSwitch)
  app.component('FitTag', FitTag)
}

export default { install }
