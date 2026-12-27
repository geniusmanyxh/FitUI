<script setup lang="ts" vapor>
// E05 组件状态展示矩阵（基础组件）：与主题包 state-matrix 共享状态清单，
// 文档页（apps/docs/theme/states.md）、视觉回归（tests/visual/components/e05-state-matrix.spec.ts）
// 与主题编辑器预览共同消费。单元格 testid 由 getStateMatrixCellId 约定：state-matrix-<组件>-<状态>。
// 静态摆拍：hover / active / focus 单元格由视觉回归与 e2e 驱动真实交互后断言。
import { FitConfigProvider } from '../index'
import { FitAlert } from '../../alert'
import { FitButton } from '../../button'
import { FitCheckbox } from '../../checkbox'
import { FitDialog } from '../../dialog'
import { FitDrawer } from '../../drawer'
import { FitDropdown, FitDropdownItem, FitDropdownMenu } from '../../dropdown'
import { FitForm, FitFormItem } from '../../form'
import { FitInput } from '../../input'
import { FitInputNumber } from '../../input-number'
import { FitMenu } from '../../menu'
import { FitMessage } from '../../message'
import { FitNotification } from '../../notification'
import { FitPagination } from '../../pagination'
import { FitPopover } from '../../popover'
import { FitRadio } from '../../radio'
import { FitSelect } from '../../select'
import { FitSwitch } from '../../switch'
import { FitTable } from '../../table'
import { FitTabs } from '../../tabs'
import { FitTextarea } from '../../textarea'
import { FitTooltip } from '../../tooltip'
import type { FitMenuItemData } from '../../menu/types'
import type { FitSelectOption } from '../../select/types'
import type { FitTabItem } from '../../tabs/types'
import type { FitTableColumn, FitTableRow } from '../../table/types'

const cities: FitSelectOption[] = [
  { value: 'bj', label: '北京' },
  { value: 'sh', label: '上海' },
  { value: 'gz', label: '广州' },
]

const menuItems: FitMenuItemData[] = [
  { key: 'home', label: '首页' },
  { key: 'users', label: '用户管理' },
  { key: 'about', label: '关于', disabled: true },
]

const tabItems: FitTabItem[] = [
  { name: 'home', label: '首页' },
  { name: 'profile', label: '个人中心' },
  { name: 'settings', label: '设置', disabled: true },
]

const tableColumns: FitTableColumn[] = [
  { key: 'name', label: '姓名', minWidth: 80 },
  { key: 'score', label: '绩效分', width: 96, align: 'right', sortable: true },
]
const tableRows: FitTableRow[] = [
  { id: 1, name: '陈立', score: 92 },
  { id: 2, name: '林晚', score: 88 },
]
</script>

<template>
  <FitConfigProvider>
    <div class="state-matrix-example" data-testid="state-matrix">
      <section class="state-matrix-example__section" data-testid="state-matrix-section-buttons">
        <h2 class="state-matrix-example__title">Button 按钮</h2>
        <div class="state-matrix-example__grid">
          <div class="state-matrix-example__cell">
            <span class="state-matrix-example__label">default</span>
            <FitButton color="primary" variant="solid" data-testid="state-matrix-button-default">
              默认
            </FitButton>
          </div>
          <div class="state-matrix-example__cell">
            <span class="state-matrix-example__label">hover</span>
            <FitButton color="primary" variant="solid" data-testid="state-matrix-button-hover">
              悬停
            </FitButton>
          </div>
          <div class="state-matrix-example__cell">
            <span class="state-matrix-example__label">active</span>
            <FitButton color="primary" variant="solid" data-testid="state-matrix-button-active">
              激活
            </FitButton>
          </div>
          <div class="state-matrix-example__cell">
            <span class="state-matrix-example__label">focus</span>
            <FitButton color="primary" variant="solid" data-testid="state-matrix-button-focus">
              聚焦
            </FitButton>
          </div>
          <div class="state-matrix-example__cell">
            <span class="state-matrix-example__label">disabled</span>
            <FitButton
              color="primary"
              variant="solid"
              disabled
              data-testid="state-matrix-button-disabled"
            >
              禁用
            </FitButton>
          </div>
          <div class="state-matrix-example__cell">
            <span class="state-matrix-example__label">loading</span>
            <FitButton
              color="primary"
              variant="solid"
              loading
              data-testid="state-matrix-button-loading"
            >
              加载中
            </FitButton>
          </div>
        </div>
      </section>

      <section class="state-matrix-example__section" data-testid="state-matrix-section-inputs">
        <h2 class="state-matrix-example__title">Input / InputNumber / Textarea 输入控件</h2>
        <div class="state-matrix-example__grid state-matrix-example__grid--wide">
          <div
            v-for="state in ['default', 'hover', 'focus', 'disabled', 'readonly', 'error']"
            :key="`input-${state}`"
            class="state-matrix-example__cell"
          >
            <span class="state-matrix-example__label">input · {{ state }}</span>
            <FitInput
              model-value="输入内容"
              :label="`Input ${state}`"
              :disabled="state === 'disabled'"
              :readonly="state === 'readonly'"
              :status="state === 'error' ? 'error' : undefined"
              :data-testid="`state-matrix-input-${state}`"
            />
          </div>
          <div
            v-for="state in ['default', 'hover', 'focus', 'disabled', 'readonly', 'error']"
            :key="`number-${state}`"
            class="state-matrix-example__cell"
          >
            <span class="state-matrix-example__label">input-number · {{ state }}</span>
            <FitInputNumber
              :model-value="1"
              :label="`InputNumber ${state}`"
              :disabled="state === 'disabled'"
              :readonly="state === 'readonly'"
              :status="state === 'error' ? 'error' : undefined"
              :data-testid="`state-matrix-input-number-${state}`"
            />
          </div>
          <div
            v-for="state in ['default', 'hover', 'focus', 'disabled', 'readonly', 'error']"
            :key="`textarea-${state}`"
            class="state-matrix-example__cell"
          >
            <span class="state-matrix-example__label">textarea · {{ state }}</span>
            <FitTextarea
              model-value="文本内容"
              :label="`Textarea ${state}`"
              :disabled="state === 'disabled'"
              :readonly="state === 'readonly'"
              :status="state === 'error' ? 'error' : undefined"
              :data-testid="`state-matrix-textarea-${state}`"
            />
          </div>
        </div>
      </section>

      <section class="state-matrix-example__section" data-testid="state-matrix-section-choices">
        <h2 class="state-matrix-example__title">Checkbox / Radio / Switch 选择控件</h2>
        <div class="state-matrix-example__grid state-matrix-example__grid--wide">
          <div
            v-for="state in [
              'default',
              'hover',
              'active',
              'focus',
              'disabled',
              'readonly',
              'error',
            ]"
            :key="`checkbox-${state}`"
            class="state-matrix-example__cell"
          >
            <span class="state-matrix-example__label">checkbox · {{ state }}</span>
            <FitCheckbox
              :model-value="state === 'active'"
              :disabled="state === 'disabled'"
              :readonly="state === 'readonly'"
              :status="state === 'error' ? 'error' : undefined"
              :data-testid="`state-matrix-checkbox-${state}`"
            >
              选项
            </FitCheckbox>
          </div>
          <div
            v-for="state in [
              'default',
              'hover',
              'active',
              'focus',
              'disabled',
              'readonly',
              'error',
            ]"
            :key="`radio-${state}`"
            class="state-matrix-example__cell"
          >
            <span class="state-matrix-example__label">radio · {{ state }}</span>
            <FitRadio
              :model-value="state === 'active' ? 'on' : 'off'"
              value="on"
              :disabled="state === 'disabled'"
              :readonly="state === 'readonly'"
              :status="state === 'error' ? 'error' : undefined"
              :data-testid="`state-matrix-radio-${state}`"
            >
              选项
            </FitRadio>
          </div>
          <div
            v-for="state in [
              'default',
              'hover',
              'active',
              'focus',
              'disabled',
              'loading',
              'readonly',
              'error',
            ]"
            :key="`switch-${state}`"
            class="state-matrix-example__cell"
          >
            <span class="state-matrix-example__label">switch · {{ state }}</span>
            <FitSwitch
              :model-value="state === 'active'"
              :disabled="state === 'disabled'"
              :loading="state === 'loading'"
              :readonly="state === 'readonly'"
              :status="state === 'error' ? 'error' : undefined"
              :aria-label="`Switch ${state}`"
              :data-testid="`state-matrix-switch-${state}`"
            />
          </div>
        </div>
      </section>

      <section class="state-matrix-example__section" data-testid="state-matrix-section-selection">
        <h2 class="state-matrix-example__title">Select / Dropdown / Pagination / Tabs / Menu</h2>
        <div class="state-matrix-example__grid state-matrix-example__grid--wide">
          <div
            v-for="state in ['default', 'hover', 'focus', 'disabled', 'error']"
            :key="`select-${state}`"
            class="state-matrix-example__cell"
          >
            <span class="state-matrix-example__label">select · {{ state }}</span>
            <FitSelect
              model-value="sh"
              :options="cities"
              :label="`Select ${state}`"
              :disabled="state === 'disabled'"
              :status="state === 'error' ? 'error' : undefined"
              :data-testid="`state-matrix-select-${state}`"
            />
          </div>
          <div
            v-for="state in ['default', 'hover', 'active', 'focus', 'disabled']"
            :key="`dropdown-${state}`"
            class="state-matrix-example__cell"
          >
            <span class="state-matrix-example__label">dropdown · {{ state }}</span>
            <FitDropdown
              :disabled="state === 'disabled'"
              :data-testid="`state-matrix-dropdown-${state}`"
            >
              <template #trigger>
                <span>操作</span>
              </template>
              <template #menu>
                <FitDropdownMenu>
                  <FitDropdownItem command="edit">编辑</FitDropdownItem>
                  <FitDropdownItem command="delete" disabled>删除</FitDropdownItem>
                </FitDropdownMenu>
              </template>
            </FitDropdown>
          </div>
          <div class="state-matrix-example__cell state-matrix-example__cell--stage">
            <span class="state-matrix-example__label">dropdown · open</span>
            <div class="state-matrix-example__stage state-matrix-example__stage--menu">
              <FitDropdown :open="true" :teleport="false" data-testid="state-matrix-dropdown-open">
                <template #trigger>
                  <span>菜单</span>
                </template>
                <template #menu>
                  <FitDropdownMenu>
                    <FitDropdownItem command="edit">编辑</FitDropdownItem>
                    <FitDropdownItem command="copy">复制</FitDropdownItem>
                    <FitDropdownItem command="delete" disabled>删除</FitDropdownItem>
                  </FitDropdownMenu>
                </template>
              </FitDropdown>
            </div>
          </div>
          <div
            v-for="state in ['default', 'hover', 'active', 'focus', 'disabled']"
            :key="`pagination-${state}`"
            class="state-matrix-example__cell state-matrix-example__cell--wide"
          >
            <span class="state-matrix-example__label">pagination · {{ state }}</span>
            <FitPagination
              :total="50"
              :current-page="state === 'active' ? 2 : 1"
              :layout="['prev', 'pager', 'next']"
              :disabled="state === 'disabled'"
              :data-testid="`state-matrix-pagination-${state}`"
            />
          </div>
          <div
            v-for="state in ['default', 'hover', 'active', 'focus', 'disabled']"
            :key="`tabs-${state}`"
            class="state-matrix-example__cell state-matrix-example__cell--wide"
          >
            <span class="state-matrix-example__label">tabs · {{ state }}</span>
            <FitTabs
              :tabs="tabItems"
              :model-value="'home'"
              :data-testid="`state-matrix-tabs-${state}`"
            >
              <template #home>首页内容</template>
              <template #profile>个人中心内容</template>
              <template #settings>设置内容</template>
            </FitTabs>
          </div>
          <div
            v-for="state in ['default', 'hover', 'active', 'focus', 'disabled']"
            :key="`menu-${state}`"
            class="state-matrix-example__cell"
          >
            <span class="state-matrix-example__label">menu · {{ state }}</span>
            <FitMenu
              :items="menuItems"
              :model-value="state === 'active' ? 'home' : ''"
              :data-testid="`state-matrix-menu-${state}`"
            />
          </div>
        </div>
      </section>

      <section class="state-matrix-example__section" data-testid="state-matrix-section-feedback">
        <h2 class="state-matrix-example__title">
          Alert / Message / Notification / Tooltip / Popover
        </h2>
        <div class="state-matrix-example__grid state-matrix-example__grid--wide">
          <div
            v-for="state in ['default', 'hover', 'active', 'focus']"
            :key="`alert-${state}`"
            class="state-matrix-example__cell state-matrix-example__cell--wide"
          >
            <span class="state-matrix-example__label">alert · {{ state }}</span>
            <FitAlert
              type="info"
              title="提示信息"
              show-icon
              closable
              :data-testid="`state-matrix-alert-${state}`"
            />
          </div>
          <div
            v-for="state in ['default', 'hover', 'active', 'focus']"
            :key="`message-${state}`"
            class="state-matrix-example__cell state-matrix-example__cell--wide"
          >
            <span class="state-matrix-example__label">message · {{ state }}</span>
            <FitMessage
              type="info"
              content="全局消息"
              show-close
              :data-testid="`state-matrix-message-${state}`"
            />
          </div>
          <div
            v-for="state in ['default', 'hover', 'active', 'focus']"
            :key="`notification-${state}`"
            class="state-matrix-example__cell state-matrix-example__cell--wide"
          >
            <span class="state-matrix-example__label">notification · {{ state }}</span>
            <FitNotification
              type="info"
              title="通知标题"
              content="通知正文"
              show-close
              :data-testid="`state-matrix-notification-${state}`"
            />
          </div>
          <div class="state-matrix-example__cell state-matrix-example__cell--stage">
            <span class="state-matrix-example__label">tooltip · default</span>
            <div class="state-matrix-example__stage">
              <FitTooltip
                :open="true"
                :teleport="false"
                placement="bottom"
                content="提示内容"
                :data-testid="'state-matrix-tooltip-default'"
              >
                <FitButton size="sm">触发</FitButton>
              </FitTooltip>
            </div>
          </div>
          <div class="state-matrix-example__cell state-matrix-example__cell--stage">
            <span class="state-matrix-example__label">tooltip · hover</span>
            <div class="state-matrix-example__stage">
              <FitTooltip
                content="悬停提示"
                :teleport="false"
                placement="bottom"
                :data-testid="'state-matrix-tooltip-hover'"
              >
                <FitButton size="sm">悬停触发</FitButton>
              </FitTooltip>
            </div>
          </div>
          <div class="state-matrix-example__cell state-matrix-example__cell--stage">
            <span class="state-matrix-example__label">tooltip · focus</span>
            <div class="state-matrix-example__stage">
              <FitTooltip
                content="聚焦提示"
                :teleport="false"
                placement="bottom"
                :data-testid="'state-matrix-tooltip-focus'"
              >
                <FitButton size="sm">聚焦触发</FitButton>
              </FitTooltip>
            </div>
          </div>
          <div class="state-matrix-example__cell state-matrix-example__cell--stage">
            <span class="state-matrix-example__label">popover · default</span>
            <div class="state-matrix-example__stage">
              <FitPopover
                :open="true"
                :teleport="false"
                placement="bottom-start"
                title="气泡标题"
                content="气泡内容"
                :data-testid="'state-matrix-popover-default'"
              >
                <FitButton size="sm">气泡</FitButton>
              </FitPopover>
            </div>
          </div>
          <div class="state-matrix-example__cell state-matrix-example__cell--stage">
            <span class="state-matrix-example__label">popover · hover</span>
            <div class="state-matrix-example__stage">
              <FitPopover
                trigger="hover"
                :teleport="false"
                placement="bottom-start"
                title="悬停气泡"
                content="悬停触发内容"
                :data-testid="'state-matrix-popover-hover'"
              >
                <FitButton size="sm">悬停</FitButton>
              </FitPopover>
            </div>
          </div>
          <div class="state-matrix-example__cell state-matrix-example__cell--stage">
            <span class="state-matrix-example__label">popover · focus</span>
            <div class="state-matrix-example__stage">
              <FitPopover
                trigger="focus"
                :teleport="false"
                placement="bottom-start"
                title="聚焦气泡"
                content="聚焦触发内容"
                :data-testid="'state-matrix-popover-focus'"
              >
                <FitButton size="sm">聚焦</FitButton>
              </FitPopover>
            </div>
          </div>
        </div>
      </section>

      <section class="state-matrix-example__section" data-testid="state-matrix-section-overlays">
        <h2 class="state-matrix-example__title">Dialog / Drawer 浮层</h2>
        <div class="state-matrix-example__grid state-matrix-example__grid--wide">
          <div class="state-matrix-example__cell state-matrix-example__cell--stage">
            <span class="state-matrix-example__label">dialog · default</span>
            <div class="state-matrix-example__stage state-matrix-example__stage--dialog">
              <FitDialog
                :open="true"
                :teleport="false"
                :lock-scroll="false"
                center
                title="对话框"
                width="280px"
                data-testid="state-matrix-dialog-default"
              >
                <p class="state-matrix-example__text">对话框正文内容</p>
              </FitDialog>
            </div>
          </div>
          <div class="state-matrix-example__cell state-matrix-example__cell--stage">
            <span class="state-matrix-example__label">drawer · default</span>
            <div class="state-matrix-example__stage state-matrix-example__stage--drawer">
              <FitDrawer
                :open="true"
                :teleport="false"
                :lock-scroll="false"
                position="right"
                size="sm"
                title="抽屉"
                show-footer
                data-testid="state-matrix-drawer-default"
              >
                <p class="state-matrix-example__text">抽屉正文内容</p>
              </FitDrawer>
            </div>
          </div>
        </div>
      </section>

      <section class="state-matrix-example__section" data-testid="state-matrix-section-table-form">
        <h2 class="state-matrix-example__title">Table / Form</h2>
        <div class="state-matrix-example__grid state-matrix-example__grid--wide">
          <div
            v-for="state in ['default', 'hover', 'focus', 'loading']"
            :key="`table-${state}`"
            class="state-matrix-example__cell state-matrix-example__cell--wide"
          >
            <span class="state-matrix-example__label">table · {{ state }}</span>
            <FitTable
              :data="tableRows"
              :columns="tableColumns"
              row-key="id"
              :loading="state === 'loading'"
              loading-text="加载中"
              :data-testid="`state-matrix-table-${state}`"
            />
          </div>
          <div class="state-matrix-example__cell state-matrix-example__cell--wide">
            <span class="state-matrix-example__label">form · default</span>
            <FitForm :model="{ name: '陈立' }" data-testid="state-matrix-form-default">
              <FitFormItem label="姓名" prop="name">
                <FitInput model-value="陈立" label="默认表单姓名" />
              </FitFormItem>
            </FitForm>
          </div>
          <div class="state-matrix-example__cell state-matrix-example__cell--wide">
            <span class="state-matrix-example__label">form · disabled</span>
            <FitForm :model="{ name: '陈立' }" disabled data-testid="state-matrix-form-disabled">
              <FitFormItem label="姓名" prop="name">
                <FitInput model-value="陈立" label="禁用表单姓名" />
              </FitFormItem>
            </FitForm>
          </div>
          <div class="state-matrix-example__cell state-matrix-example__cell--wide">
            <span class="state-matrix-example__label">form · error</span>
            <FitForm :model="{ name: '' }" data-testid="state-matrix-form-error">
              <FitFormItem label="姓名" prop="name" required error="请输入姓名">
                <FitInput model-value="" label="错误表单姓名" />
              </FitFormItem>
            </FitForm>
          </div>
        </div>
      </section>
    </div>
  </FitConfigProvider>
</template>

<style>
.state-matrix-example {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-24);
  padding: var(--fit-space-24);
  background: var(--fit-color-bg-page);
  color: var(--fit-color-text-primary);
  font-family: var(--fit-font-family);
  font-size: var(--fit-text-body-size);
  line-height: var(--fit-text-body-line-height);
}
.state-matrix-example__section {
  padding: var(--fit-space-20);
  border: var(--fit-border-width) solid var(--fit-color-border);
  border-radius: var(--fit-radius-card);
  background: var(--fit-color-bg-surface);
}
.state-matrix-example__title {
  margin: 0 0 var(--fit-space-16);
  font-size: var(--fit-text-title-size);
  line-height: var(--fit-text-title-line-height);
  font-weight: var(--fit-font-weight-semibold);
}
.state-matrix-example__grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--fit-space-16);
  align-items: start;
}
.state-matrix-example__grid--wide {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.state-matrix-example__cell {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-8);
  min-width: 0;
  padding: var(--fit-space-12);
  border: var(--fit-border-width) dashed var(--fit-color-border);
  border-radius: var(--fit-radius-md);
  background: var(--fit-color-bg-page);
}
.state-matrix-example__cell--wide {
  grid-column: span 1;
}
.state-matrix-example__cell--stage {
  min-height: 150px;
}
.state-matrix-example__label {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}
.state-matrix-example__stage {
  position: relative;
  min-height: 96px;
  padding: var(--fit-space-8);
  overflow: hidden;
  border-radius: var(--fit-radius-sm);
  background: var(--fit-color-bg-surface);
}
.state-matrix-example__stage--menu {
  min-height: 180px;
}
.state-matrix-example__stage--dialog {
  min-height: 220px;
}
.state-matrix-example__stage--drawer {
  min-height: 220px;
}
.state-matrix-example__text {
  margin: 0;
}
</style>
