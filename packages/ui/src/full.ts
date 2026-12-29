// 由 @fit-internal/generators 生成，禁止手改。

import type { App } from 'vue'
import './style'
import { FitAlert } from './alert/index'
import { FitAvatar } from './avatar/index'
import { FitBadge } from './badge/index'
import { FitBreadcrumb, FitBreadcrumbItem } from './breadcrumb/index'
import { FitButton, FitButtonGroup } from './button/index'
import { FitCard } from './card/index'
import { FitCheckbox, FitCheckboxGroup } from './checkbox/index'
import { FitCodeBlock } from './code-block/index'
import { FitConfigProvider } from './config-provider/index'
import { FitDatePicker } from './date-picker/index'
import { FitDateRangePicker } from './date-range-picker/index'
import { FitDialog } from './dialog/index'
import { FitDivider } from './divider/index'
import { FitDrawer } from './drawer/index'
import { FitDropdown, FitDropdownMenu, FitDropdownItem } from './dropdown/index'
import { FitEmpty } from './empty/index'
import { FitForm, FitFormItem } from './form/index'
import { FitGrid, FitGridItem } from './grid/index'
import { FitIcon, registerIcons, getRegisteredIcon } from './icon/index'
import { FitInput } from './input/index'
import { FitInputNumber } from './input-number/index'
import { FitLoading, vLoading } from './loading/index'
import { FitMenu, FitMenuItem, FitSubMenu } from './menu/index'
import { FitMessage, FitMessageHost, useMessage } from './message/index'
import { FitNotification, FitNotificationHost, useNotification } from './notification/index'
import { FitPagination } from './pagination/index'
import { FitPopover } from './popover/index'
import { FitProgress } from './progress/index'
import { FitRadio, FitRadioGroup } from './radio/index'
import { FitResult } from './result/index'
import { FitSelect } from './select/index'
import { FitSkeleton, FitSkeletonItem } from './skeleton/index'
import { FitSpace } from './space/index'
import { FitSwitch } from './switch/index'
import { FitTable } from './table/index'
import { FitTabs, FitTabPane } from './tabs/index'
import { FitTag } from './tag/index'
import { FitTextarea } from './textarea/index'
import { FitTimePicker } from './time-picker/index'
import { FitTooltip } from './tooltip/index'
import { FitUpload } from './upload/index'

export * from './index'

export function install(app: App): void {
  app.component('FitAlert', FitAlert)
  app.component('FitAvatar', FitAvatar)
  app.component('FitBadge', FitBadge)
  app.component('FitBreadcrumb', FitBreadcrumb)
  app.component('FitBreadcrumbItem', FitBreadcrumbItem)
  app.component('FitButton', FitButton)
  app.component('FitButtonGroup', FitButtonGroup)
  app.component('FitCard', FitCard)
  app.component('FitCheckbox', FitCheckbox)
  app.component('FitCheckboxGroup', FitCheckboxGroup)
  app.component('FitCodeBlock', FitCodeBlock)
  app.component('FitConfigProvider', FitConfigProvider)
  app.component('FitDatePicker', FitDatePicker)
  app.component('FitDateRangePicker', FitDateRangePicker)
  app.component('FitDialog', FitDialog)
  app.component('FitDivider', FitDivider)
  app.component('FitDrawer', FitDrawer)
  app.component('FitDropdown', FitDropdown)
  app.component('FitDropdownMenu', FitDropdownMenu)
  app.component('FitDropdownItem', FitDropdownItem)
  app.component('FitEmpty', FitEmpty)
  app.component('FitForm', FitForm)
  app.component('FitFormItem', FitFormItem)
  app.component('FitGrid', FitGrid)
  app.component('FitGridItem', FitGridItem)
  app.component('FitIcon', FitIcon)
  app.component('registerIcons', registerIcons)
  app.component('getRegisteredIcon', getRegisteredIcon)
  app.component('FitInput', FitInput)
  app.component('FitInputNumber', FitInputNumber)
  app.component('FitLoading', FitLoading)
  app.component('vLoading', vLoading)
  app.component('FitMenu', FitMenu)
  app.component('FitMenuItem', FitMenuItem)
  app.component('FitSubMenu', FitSubMenu)
  app.component('FitMessage', FitMessage)
  app.component('FitMessageHost', FitMessageHost)
  app.component('useMessage', useMessage)
  app.component('FitNotification', FitNotification)
  app.component('FitNotificationHost', FitNotificationHost)
  app.component('useNotification', useNotification)
  app.component('FitPagination', FitPagination)
  app.component('FitPopover', FitPopover)
  app.component('FitProgress', FitProgress)
  app.component('FitRadio', FitRadio)
  app.component('FitRadioGroup', FitRadioGroup)
  app.component('FitResult', FitResult)
  app.component('FitSelect', FitSelect)
  app.component('FitSkeleton', FitSkeleton)
  app.component('FitSkeletonItem', FitSkeletonItem)
  app.component('FitSpace', FitSpace)
  app.component('FitSwitch', FitSwitch)
  app.component('FitTable', FitTable)
  app.component('FitTabs', FitTabs)
  app.component('FitTabPane', FitTabPane)
  app.component('FitTag', FitTag)
  app.component('FitTextarea', FitTextarea)
  app.component('FitTimePicker', FitTimePicker)
  app.component('FitTooltip', FitTooltip)
  app.component('FitUpload', FitUpload)
}

export default { install }
