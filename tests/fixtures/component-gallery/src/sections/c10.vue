<script setup lang="ts" vapor>
// C10 分片：Tabs 类型（line/card/stretch）× Menu 方向（vertical/horizontal）与折叠 × Breadcrumb。
// 主题由外层 app.vue 驱动；全部为静态摆拍（数据驱动模式，无计时器/无动态入队），保证视觉基准稳定。
import { FitBreadcrumb, FitMenu, FitTabs } from '@geniusmanyxh/fit-ui'
import type { FitBreadcrumbItemData, FitMenuItemData, FitTabItem } from '@geniusmanyxh/fit-ui'
import { settingsIcon } from '../../../../../packages/icons/src/icons/settings'
import { userIcon } from '../../../../../packages/icons/src/icons/user'
import { checkIcon } from '../../../../../packages/icons/src/icons/check'

const tabItems: FitTabItem[] = [
  { name: 'home', label: '首页' },
  { name: 'profile', label: '个人中心' },
  { name: 'settings', label: '设置', disabled: true },
]
const stretchTabs: FitTabItem[] = [
  { name: 'day', label: '日' },
  { name: 'week', label: '周' },
  { name: 'month', label: '月' },
]

const menuItems: FitMenuItemData[] = [
  { key: 'home', label: '首页' },
  { key: 'users', label: '用户管理' },
  {
    key: 'system',
    label: '系统设置',
    children: [
      { key: 'system-base', label: '基本设置' },
      { key: 'system-security', label: '安全设置' },
    ],
  },
  { key: 'about', label: '关于', disabled: true },
]
const collapseItems: FitMenuItemData[] = [
  { key: 'home', label: '首页', icon: checkIcon },
  { key: 'users', label: '用户管理', icon: userIcon },
  { key: 'system', label: '系统设置', icon: settingsIcon },
]

const breadcrumbItems: FitBreadcrumbItemData[] = [
  { label: '首页', to: '/' },
  { label: '用户管理', to: '/users' },
  { label: '用户列表' },
]
</script>

<template>
  <div data-testid="gallery-c10">
    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">Tabs 类型</h2>
      <div class="fit-gallery__row">
        <span class="fit-gallery__label">line</span>
        <div class="c10-tabs-cell">
          <FitTabs :tabs="tabItems" data-testid="gallery-tabs-line">
            <template #home>首页内容</template>
            <template #profile>个人中心内容</template>
            <template #settings>设置内容</template>
          </FitTabs>
        </div>
      </div>
      <div class="fit-gallery__row">
        <span class="fit-gallery__label">card</span>
        <div class="c10-tabs-cell">
          <FitTabs :tabs="tabItems" type="card" data-testid="gallery-tabs-card">
            <template #home>首页内容</template>
            <template #profile>个人中心内容</template>
            <template #settings>设置内容</template>
          </FitTabs>
        </div>
        <div class="c10-tabs-cell">
          <FitTabs :tabs="stretchTabs" type="card" stretch data-testid="gallery-tabs-stretch">
            <template #day>日视图</template>
            <template #week>周视图</template>
            <template #month>月视图</template>
          </FitTabs>
        </div>
      </div>
    </section>

    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">Menu 方向与折叠</h2>
      <div class="fit-gallery__row c10-menu-row">
        <span class="fit-gallery__label">vertical</span>
        <FitMenu
          :items="menuItems"
          :default-openeds="['system']"
          unique-opened
          data-testid="gallery-menu-vertical"
        />
        <span class="fit-gallery__label">collapse</span>
        <FitMenu :items="collapseItems" collapse data-testid="gallery-menu-collapsed" />
      </div>
      <div class="fit-gallery__row">
        <span class="fit-gallery__label">horizontal</span>
        <FitMenu :items="menuItems" mode="horizontal" data-testid="gallery-menu-horizontal" />
      </div>
    </section>

    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">Breadcrumb 分隔符</h2>
      <div class="fit-gallery__row">
        <span class="fit-gallery__label">默认 /</span>
        <FitBreadcrumb :items="breadcrumbItems" data-testid="gallery-breadcrumb-default" />
      </div>
      <div class="fit-gallery__row">
        <span class="fit-gallery__label">自定义 &gt;</span>
        <FitBreadcrumb
          :items="breadcrumbItems"
          separator=">"
          data-testid="gallery-breadcrumb-custom"
        />
      </div>
    </section>
  </div>
</template>

<style>
.c10-tabs-cell {
  flex: 1 1 320px;
  max-width: 480px;
}
.c10-menu-row {
  align-items: flex-start;
}
</style>
