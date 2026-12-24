<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitConfigProvider } from '../../config-provider'
import { FitButton } from '../../button'
import { FitDropdown, FitDropdownMenu, FitDropdownItem } from '../index'

const lastCommand = ref('（尚未选择）')
</script>

<template>
  <FitConfigProvider>
    <div class="dropdown-example">
      <FitDropdown data-testid="dd-basic" @command="lastCommand = String($event)">
        <template #trigger>
          <FitButton data-testid="dd-basic-trigger">操作</FitButton>
        </template>
        <template #menu>
          <FitDropdownMenu>
            <FitDropdownItem command="edit" data-testid="dd-basic-edit">编辑</FitDropdownItem>
            <FitDropdownItem command="copy">复制</FitDropdownItem>
            <FitDropdownItem command="delete" divided>删除</FitDropdownItem>
          </FitDropdownMenu>
        </template>
      </FitDropdown>
      <span data-testid="dd-basic-result">最近命令：{{ lastCommand }}</span>
      <FitDropdown disabled data-testid="dd-disabled">
        <template #trigger>
          <FitButton data-testid="dd-disabled-trigger">禁用</FitButton>
        </template>
        <template #menu>
          <FitDropdownMenu>
            <FitDropdownItem command="noop">不可达</FitDropdownItem>
          </FitDropdownMenu>
        </template>
      </FitDropdown>
    </div>
  </FitConfigProvider>
</template>

<style>
.dropdown-example {
  display: flex;
  gap: var(--fit-space-16);
  align-items: center;
  font-family: var(--fit-font-family);
  font-size: var(--fit-font-size-body);
  color: var(--fit-color-text-primary);
}
</style>
