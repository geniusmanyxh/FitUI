<script setup lang="ts" vapor>
import { FitConfigProvider } from '../../config-provider'
import { FitButton } from '../../button'
import { FitDropdown, FitDropdownMenu, FitDropdownItem } from '../index'
</script>

<template>
  <FitConfigProvider>
    <div class="dropdown-hover-example">
      <FitDropdown trigger="hover" placement="top-end" data-testid="dd-hover">
        <template #trigger>
          <FitButton data-testid="dd-hover-trigger">悬停展开</FitButton>
        </template>
        <template #menu>
          <FitDropdownMenu>
            <FitDropdownItem command="profile" data-testid="dd-hover-profile">
              个人中心
            </FitDropdownItem>
            <FitDropdownItem command="settings">设置</FitDropdownItem>
            <FitDropdownItem command="logout" divided>退出登录</FitDropdownItem>
          </FitDropdownMenu>
        </template>
      </FitDropdown>
    </div>
  </FitConfigProvider>
</template>

<style>
.dropdown-hover-example {
  display: flex;
  gap: var(--fit-space-16);
  align-items: center;
  font-family: var(--fit-font-family);
  font-size: var(--fit-font-size-body);
  color: var(--fit-color-text-primary);
}
</style>
