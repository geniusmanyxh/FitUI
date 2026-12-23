// 由 @fit-internal/generators 生成，禁止手改。

import type { App } from 'vue'
import './style'
import { FitButton, FitButtonGroup } from './button/index'
import { FitCheckbox, FitCheckboxGroup } from './checkbox/index'
import { FitConfigProvider } from './config-provider/index'
import { FitDivider } from './divider/index'
import { FitForm, FitFormItem } from './form/index'
import { FitIcon, registerIcons, getRegisteredIcon } from './icon/index'
import { FitRadio, FitRadioGroup } from './radio/index'
import { FitSwitch } from './switch/index'

export * from './index'

export function install(app: App): void {
  app.component('FitButton', FitButton)
  app.component('FitButtonGroup', FitButtonGroup)
  app.component('FitCheckbox', FitCheckbox)
  app.component('FitCheckboxGroup', FitCheckboxGroup)
  app.component('FitConfigProvider', FitConfigProvider)
  app.component('FitDivider', FitDivider)
  app.component('FitForm', FitForm)
  app.component('FitFormItem', FitFormItem)
  app.component('FitIcon', FitIcon)
  app.component('registerIcons', registerIcons)
  app.component('getRegisteredIcon', getRegisteredIcon)
  app.component('FitRadio', FitRadio)
  app.component('FitRadioGroup', FitRadioGroup)
  app.component('FitSwitch', FitSwitch)
}

export default { install }
