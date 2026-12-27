<script setup lang="ts" vapor>
// E05 品牌色传递场景：FitConfigProvider 自定义品牌色 + 明暗切换，
// 覆盖 Dialog / Drawer / Select 下拉 / Tooltip / Popover / Dropdown / Message / Notification / Loading
// 全部 Teleport 浮层的主题与品牌四变量继承（真实浏览器计算样式验证）。
import { ref } from 'vue'
import { FitButton } from '../../../../../packages/ui/src/button/index'
import { FitConfigProvider } from '../../../../../packages/ui/src/config-provider/index'
import { FitDialog } from '../../../../../packages/ui/src/dialog/index'
import { FitDrawer } from '../../../../../packages/ui/src/drawer/index'
import {
  FitDropdown,
  FitDropdownItem,
  FitDropdownMenu,
} from '../../../../../packages/ui/src/dropdown/index'
import { FitLoading } from '../../../../../packages/ui/src/loading/index'
import { FitMessageHost, useMessage } from '../../../../../packages/ui/src/message/index'
import {
  FitNotificationHost,
  useNotification,
} from '../../../../../packages/ui/src/notification/index'
import { FitPopover } from '../../../../../packages/ui/src/popover/index'
import { FitSelect } from '../../../../../packages/ui/src/select/index'
import { FitTooltip } from '../../../../../packages/ui/src/tooltip/index'
import type { FitSelectOption } from '../../../../../packages/ui/src/select/types'

const params = new URLSearchParams(window.location.search)
const theme = ref<'light' | 'dark'>(params.get('theme') === 'dark' ? 'dark' : 'light')
const brand = ref('#0369a1')

const dialogOpen = ref(false)
const drawerOpen = ref(false)
const showLoading = ref(false)
const selectValue = ref('sh')
const options: FitSelectOption[] = [
  { value: 'bj', label: '北京' },
  { value: 'sh', label: '上海' },
]

const { message } = useMessage()
const { notification } = useNotification()

function switchBrand() {
  brand.value = '#b91c1c'
}
function toggleTheme() {
  theme.value = theme.value === 'light' ? 'dark' : 'light'
}
</script>

<template>
  <FitConfigProvider :theme="theme" :primary-color="brand" data-testid="brand-provider">
    <div class="brand-teleport">
      <FitButton color="primary" variant="solid" data-testid="brand-button">主按钮</FitButton>
      <FitButton data-testid="brand-switch" @click="switchBrand">切换品牌色</FitButton>
      <FitButton data-testid="brand-theme-toggle" @click="toggleTheme">切换主题</FitButton>

      <FitButton data-testid="brand-dialog-open" @click="dialogOpen = true">打开对话框</FitButton>
      <FitDialog v-model:open="dialogOpen" title="品牌对话框" data-testid="brand-dialog">
        <p>对话框正文</p>
        <FitButton color="primary" variant="solid" data-testid="brand-dialog-btn">
          对话框主按钮
        </FitButton>
      </FitDialog>

      <FitButton data-testid="brand-drawer-open" @click="drawerOpen = true">打开抽屉</FitButton>
      <FitDrawer v-model:open="drawerOpen" title="品牌抽屉" data-testid="brand-drawer">
        <FitButton color="primary" variant="solid" data-testid="brand-drawer-btn">
          抽屉主按钮
        </FitButton>
      </FitDrawer>

      <FitSelect
        v-model="selectValue"
        :options="options"
        label="品牌选择"
        data-testid="brand-select"
      />

      <FitTooltip content="品牌提示" data-testid="brand-tooltip">
        <FitButton data-testid="brand-tooltip-trigger">悬停提示</FitButton>
      </FitTooltip>

      <FitPopover title="品牌气泡" content="气泡内容" data-testid="brand-popover">
        <FitButton data-testid="brand-popover-trigger">打开气泡</FitButton>
      </FitPopover>

      <FitDropdown data-testid="brand-dropdown">
        <template #trigger>
          <span>品牌菜单</span>
        </template>
        <template #menu>
          <FitDropdownMenu>
            <FitDropdownItem command="a">操作一</FitDropdownItem>
            <FitDropdownItem command="b">操作二</FitDropdownItem>
          </FitDropdownMenu>
        </template>
      </FitDropdown>

      <FitButton
        data-testid="brand-message-btn"
        @click="message({ content: '品牌消息', duration: 0 })"
      >
        弹消息
      </FitButton>
      <FitButton
        data-testid="brand-notification-btn"
        @click="notification({ title: '品牌通知', content: '通知内容', duration: 0 })"
      >
        弹通知
      </FitButton>
      <FitButton data-testid="brand-loading-btn" @click="showLoading = true">全屏加载</FitButton>
      <FitLoading :loading="showLoading" fullscreen text="加载中" />

      <FitMessageHost />
      <FitNotificationHost />
    </div>
  </FitConfigProvider>
</template>

<style>
.brand-teleport {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fit-space-12);
  align-items: center;
  padding: var(--fit-space-16);
}
</style>
