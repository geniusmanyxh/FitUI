<script setup lang="ts" vapor>
// 场景 7（跨组件组合）：Dropdown 外部点击关闭 —— Dialog 内嵌 Dropdown 与 Input：
// 点击菜单外（Dialog 内 Input）只关菜单不关 Dialog；ESC 顶层栈先关菜单；
// 菜单项 command 事件在浮层内正常广播。
import { ref } from 'vue'
import { FitButton } from '../../../../../packages/ui/src/button/index'
import { FitConfigProvider } from '../../../../../packages/ui/src/config-provider/index'
import { FitDialog } from '../../../../../packages/ui/src/dialog/index'
import {
  FitDropdown,
  FitDropdownItem,
  FitDropdownMenu,
} from '../../../../../packages/ui/src/dropdown/index'
import { FitInput } from '../../../../../packages/ui/src/input/index'

const dialogOpen = ref(false)
const lastCommand = ref('（尚未选择）')
const text = ref('')
</script>

<template>
  <FitConfigProvider>
    <div class="ig-dd">
      <FitButton
        color="primary"
        variant="solid"
        data-testid="ig-dd-dialog-open"
        @click="dialogOpen = true"
      >
        打开对话框
      </FitButton>
      <span data-testid="ig-dd-command">最近命令：{{ lastCommand }}</span>
      <span data-testid="ig-dd-text">{{ text }}</span>

      <FitDialog
        v-model:open="dialogOpen"
        title="下拉与输入"
        width="420px"
        data-testid="ig-dd-dialog"
      >
        <div class="ig-dd__row">
          <FitDropdown data-testid="ig-dd-dropdown" @command="lastCommand = String($event)">
            <template #trigger>
              <span data-testid="ig-dd-trigger">操作</span>
            </template>
            <template #menu>
              <FitDropdownMenu>
                <FitDropdownItem command="edit" data-testid="ig-dd-edit">编辑</FitDropdownItem>
                <FitDropdownItem command="copy" data-testid="ig-dd-copy">复制</FitDropdownItem>
                <FitDropdownItem command="delete" divided data-testid="ig-dd-delete"
                  >删除</FitDropdownItem
                >
              </FitDropdownMenu>
            </template>
          </FitDropdown>
          <FitInput
            v-model="text"
            placeholder="外部点击目标"
            aria-label="外部点击目标"
            data-testid="ig-dd-input"
          />
        </div>
      </FitDialog>
    </div>
  </FitConfigProvider>
</template>

<style>
.ig-dd {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fit-space-12);
  align-items: center;
}
.ig-dd__row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fit-space-12);
  align-items: center;
}
</style>
