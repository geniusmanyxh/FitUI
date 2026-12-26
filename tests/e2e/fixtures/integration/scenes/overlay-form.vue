<script setup lang="ts" vapor>
// 场景 5+6（跨组件组合）：Dialog 焦点循环 / Drawer×Dialog 嵌套 ——
// Drawer 内嵌 Form+Input，内层 Dialog 再嵌 Input：焦点圈定、ESC 顶层栈、
// 滚动锁计数恢复、z-index 递增与逐层焦点还原。
import { reactive, ref } from 'vue'
import { FitButton } from '../../../../../packages/ui/src/button/index'
import { FitConfigProvider } from '../../../../../packages/ui/src/config-provider/index'
import { FitDialog } from '../../../../../packages/ui/src/dialog/index'
import { FitDrawer } from '../../../../../packages/ui/src/drawer/index'
import { FitForm, FitFormItem, type FitFormRule } from '../../../../../packages/ui/src/form/index'
import { FitInput } from '../../../../../packages/ui/src/input/index'

const drawerOpen = ref(false)
const dialogOpen = ref(false)
const model = reactive({ name: '', remark: '' })
const rules: Record<string, FitFormRule[]> = {
  name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
}
</script>

<template>
  <FitConfigProvider>
    <div class="ig-ov">
      <FitButton
        color="primary"
        variant="solid"
        data-testid="ig-ov-drawer-open"
        @click="drawerOpen = true"
      >
        打开抽屉
      </FitButton>
      <span data-testid="ig-ov-state">
        {{ drawerOpen ? '抽屉开' : '抽屉关' }}/{{ dialogOpen ? '内开' : '内关' }}
      </span>
      <span data-testid="ig-ov-model">{{ model.name }} / {{ model.remark }}</span>

      <FitDrawer v-model:open="drawerOpen" title="抽屉表单" size="sm" data-testid="ig-ov-drawer">
        <FitForm :model="model" :rules="rules" label-width="72px" data-testid="ig-ov-form">
          <FitFormItem label="姓名" prop="name" for="ig-ov-name">
            <FitInput id="ig-ov-name" v-model="model.name" data-testid="ig-ov-name" />
          </FitFormItem>
        </FitForm>
        <FitButton data-testid="ig-ov-dialog-open" @click="dialogOpen = true"
          >打开内层对话框</FitButton
        >
      </FitDrawer>

      <FitDialog
        v-model:open="dialogOpen"
        title="内层对话框"
        width="360px"
        data-testid="ig-ov-dialog"
      >
        <FitInput
          v-model="model.remark"
          placeholder="备注"
          aria-label="备注"
          data-testid="ig-ov-remark"
        />
      </FitDialog>
    </div>
  </FitConfigProvider>
</template>

<style>
.ig-ov {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fit-space-12);
  align-items: center;
}
</style>
