<script setup lang="ts" vapor>
// C07 分片：Tooltip / Popover / Dropdown 内联打开态矩阵 + 触发方式交互行。
// 主题由外层 app.vue 的 main[data-fit-theme] 驱动；inline 浮层不绑 teleportProps，继承 DOM 主题。
// 单根包裹（data-testid=gallery-c07）供视觉基准按 locator 截图；交互行初始全关，不影响基准。
import {
  FitButton,
  FitTooltip,
  FitPopover,
  FitDropdown,
  FitDropdownMenu,
  FitDropdownItem,
} from '@geniusmanyxh/fit-ui'
import type { FitPlacement } from '@geniusmanyxh/fit-ui'

const tipPlacements: FitPlacement[] = [
  'top',
  'bottom',
  'left',
  'right',
  'top-start',
  'top-end',
  'bottom-start',
  'bottom-end',
]
</script>

<template>
  <div data-testid="gallery-c07">
    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">Tooltip 内联打开态（方位矩阵）</h2>
      <div class="fit-gallery__row">
        <div v-for="p in tipPlacements" :key="p" class="c07-cell">
          <FitTooltip
            :open="true"
            :teleport="false"
            :offset="4"
            content="提示"
            :placement="p"
            :data-testid="`gallery-tip-${p}`"
          >
            <FitButton size="sm">触发</FitButton>
          </FitTooltip>
        </div>
      </div>
    </section>

    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">Popover 内联打开态</h2>
      <div class="fit-gallery__row">
        <div class="c07-stage">
          <div class="c07-stage__anchor-top">
            <FitPopover
              :open="true"
              :teleport="false"
              placement="bottom-start"
              title="气泡标题"
              content="bottom-start 方位，带箭头"
              data-testid="gallery-pov-basic"
            >
              <FitButton size="sm">气泡</FitButton>
            </FitPopover>
          </div>
        </div>
        <div class="c07-stage">
          <div class="c07-stage__anchor-bottom">
            <FitPopover
              :open="true"
              :teleport="false"
              placement="top-end"
              :width="220"
              :show-arrow="false"
              title="无箭头"
              content="top-end 方位，width=220"
              data-testid="gallery-pov-top"
            >
              <FitButton size="sm">宽面板</FitButton>
            </FitPopover>
          </div>
        </div>
      </div>
    </section>

    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">Dropdown 内联打开态</h2>
      <div class="fit-gallery__row">
        <div class="c07-stage">
          <div class="c07-stage__anchor-top">
            <FitDropdown
              :open="true"
              :teleport="false"
              placement="bottom-start"
              data-testid="gallery-dd-basic"
            >
              <template #trigger>
                <FitButton size="sm">操作</FitButton>
              </template>
              <template #menu>
                <FitDropdownMenu>
                  <FitDropdownItem command="edit">编辑</FitDropdownItem>
                  <FitDropdownItem command="copy">复制</FitDropdownItem>
                  <FitDropdownItem command="paste" disabled>粘贴（禁用）</FitDropdownItem>
                  <FitDropdownItem command="delete" divided>删除</FitDropdownItem>
                </FitDropdownMenu>
              </template>
            </FitDropdown>
          </div>
        </div>
        <div class="c07-stage">
          <div class="c07-stage__anchor-left">
            <FitDropdown
              :open="true"
              :teleport="false"
              placement="right-start"
              data-testid="gallery-dd-right"
            >
              <template #trigger>
                <FitButton size="sm">更多</FitButton>
              </template>
              <template #menu>
                <FitDropdownMenu>
                  <FitDropdownItem command="profile">个人中心</FitDropdownItem>
                  <FitDropdownItem command="logout" divided>退出登录</FitDropdownItem>
                </FitDropdownMenu>
              </template>
            </FitDropdown>
          </div>
        </div>
      </div>
    </section>

    <section class="fit-gallery__section">
      <h2 class="fit-gallery__section-title">触发方式交互（初始关闭）</h2>
      <div class="fit-gallery__row">
        <FitTooltip :teleport="false" content="悬停提示" data-testid="gallery-tip-hover">
          <FitButton size="sm" data-testid="gallery-tip-hover-trigger">hover 提示</FitButton>
        </FitTooltip>
        <FitPopover :teleport="false" content="点击触发的气泡" data-testid="gallery-pov-click">
          <FitButton size="sm" data-testid="gallery-pov-click-trigger">click 气泡</FitButton>
        </FitPopover>
        <FitDropdown :teleport="false" data-testid="gallery-dd-click">
          <template #trigger>
            <FitButton size="sm" data-testid="gallery-dd-click-trigger">click 菜单</FitButton>
          </template>
          <template #menu>
            <FitDropdownMenu>
              <FitDropdownItem command="a">选项 A</FitDropdownItem>
              <FitDropdownItem command="b">选项 B</FitDropdownItem>
            </FitDropdownMenu>
          </template>
        </FitDropdown>
        <FitDropdown :teleport="false" trigger="hover" data-testid="gallery-dd-hover">
          <template #trigger>
            <FitButton size="sm" data-testid="gallery-dd-hover-trigger">hover 菜单</FitButton>
          </template>
          <template #menu>
            <FitDropdownMenu>
              <FitDropdownItem command="c">选项 C</FitDropdownItem>
            </FitDropdownMenu>
          </template>
        </FitDropdown>
      </div>
    </section>
  </div>
</template>

<style>
.c07-cell {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 180px;
  height: 120px;
  border: var(--fit-border-width) solid var(--fit-color-border);
  border-radius: var(--fit-radius-md);
  background: var(--fit-color-bg-page);
}
.c07-stage {
  position: relative;
  width: 320px;
  height: 220px;
  overflow: hidden;
  border: var(--fit-border-width) solid var(--fit-color-border);
  border-radius: var(--fit-radius-card);
  background: var(--fit-color-bg-page);
}
.c07-stage__anchor-top {
  position: absolute;
  top: var(--fit-space-16);
  left: var(--fit-space-16);
}
.c07-stage__anchor-bottom {
  position: absolute;
  right: var(--fit-space-16);
  bottom: var(--fit-space-16);
}
.c07-stage__anchor-left {
  position: absolute;
  top: 50%;
  left: var(--fit-space-16);
  transform: translateY(-50%);
}
</style>
