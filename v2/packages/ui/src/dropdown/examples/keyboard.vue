<script setup lang="ts" vapor>
import { FitConfigProvider } from '../../config-provider'
import { FitButton } from '../../button'
import { FitDropdown, FitDropdownMenu, FitDropdownItem } from '../index'
</script>

<template>
  <FitConfigProvider>
    <div class="dropdown-keyboard-example">
      <FitDropdown placement="bottom-start" data-testid="dd-keyboard">
        <template #trigger>
          <FitButton data-testid="dd-keyboard-trigger">键盘可达（Enter / 方向键）</FitButton>
        </template>
        <template #menu>
          <FitDropdownMenu>
            <FitDropdownItem command="first" data-testid="dd-keyboard-first">首项</FitDropdownItem>
            <FitDropdownItem command="skip" disabled>禁用项（导航跳过）</FitDropdownItem>
            <FitDropdownItem command="last" data-testid="dd-keyboard-last">末项</FitDropdownItem>
          </FitDropdownMenu>
        </template>
      </FitDropdown>
      <FitDropdown :hide-on-click="false" data-testid="dd-keep-open">
        <template #trigger>
          <FitButton data-testid="dd-keep-open-trigger">点选不关闭</FitButton>
        </template>
        <template #menu>
          <FitDropdownMenu>
            <FitDropdownItem command="a">选项 A</FitDropdownItem>
            <FitDropdownItem command="b">选项 B</FitDropdownItem>
          </FitDropdownMenu>
        </template>
      </FitDropdown>
    </div>
  </FitConfigProvider>
</template>

<style>
.dropdown-keyboard-example {
  display: flex;
  gap: var(--fit-space-16);
  align-items: center;
  font-family: var(--fit-font-family);
  font-size: var(--fit-font-size-body);
  color: var(--fit-color-text-primary);
}
</style>
