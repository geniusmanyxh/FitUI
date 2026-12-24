// 由 @fit-internal/generators 生成，禁止手改。

import type { App } from 'vue'
import './style'
import { FitAvatar } from './avatar/index'
import { FitBadge } from './badge/index'
import { FitButton, FitButtonGroup } from './button/index'
import { FitCard } from './card/index'
import { FitCheckbox, FitCheckboxGroup } from './checkbox/index'
import { FitConfigProvider } from './config-provider/index'
import { FitDialog } from './dialog/index'
import { FitDivider } from './divider/index'
import { FitDrawer } from './drawer/index'
import { FitEmpty } from './empty/index'
import { FitForm, FitFormItem } from './form/index'
import { FitIcon, registerIcons, getRegisteredIcon } from './icon/index'
import { FitInput } from './input/index'
import { FitInputNumber } from './input-number/index'
import { FitLoading, vLoading } from './loading/index'
import { FitProgress } from './progress/index'
import { FitRadio, FitRadioGroup } from './radio/index'
import { FitResult } from './result/index'
import { FitSkeleton, FitSkeletonItem } from './skeleton/index'
import { FitSwitch } from './switch/index'
import { FitTag } from './tag/index'
import { FitTextarea } from './textarea/index'

export * from './index'

export function install(app: App): void {
  app.component('FitAvatar', FitAvatar)
  app.component('FitBadge', FitBadge)
  app.component('FitButton', FitButton)
  app.component('FitButtonGroup', FitButtonGroup)
  app.component('FitCard', FitCard)
  app.component('FitCheckbox', FitCheckbox)
  app.component('FitCheckboxGroup', FitCheckboxGroup)
  app.component('FitConfigProvider', FitConfigProvider)
  app.component('FitDialog', FitDialog)
  app.component('FitDivider', FitDivider)
  app.component('FitDrawer', FitDrawer)
  app.component('FitEmpty', FitEmpty)
  app.component('FitForm', FitForm)
  app.component('FitFormItem', FitFormItem)
  app.component('FitIcon', FitIcon)
  app.component('registerIcons', registerIcons)
  app.component('getRegisteredIcon', getRegisteredIcon)
  app.component('FitInput', FitInput)
  app.component('FitInputNumber', FitInputNumber)
  app.component('FitLoading', FitLoading)
  app.component('vLoading', vLoading)
  app.component('FitProgress', FitProgress)
  app.component('FitRadio', FitRadio)
  app.component('FitRadioGroup', FitRadioGroup)
  app.component('FitResult', FitResult)
  app.component('FitSkeleton', FitSkeleton)
  app.component('FitSkeletonItem', FitSkeletonItem)
  app.component('FitSwitch', FitSwitch)
  app.component('FitTag', FitTag)
  app.component('FitTextarea', FitTextarea)
}

export default { install }
