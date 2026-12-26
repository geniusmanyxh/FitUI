<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitConfigProvider } from '../../config-provider'
import { FitButton } from '../../button'
import { FitDrawer } from '../../drawer'
import { FitDialog } from '../index'

const outer = ref(false)
const drawer = ref(false)
const inner = ref(false)
</script>

<template>
  <FitConfigProvider>
    <div class="dialog-example">
      <FitButton
        color="primary"
        variant="solid"
        data-testid="dlg-nested-open"
        @click="outer = true"
      >
        打开外层对话框
      </FitButton>
      <span data-testid="dlg-nested-state">
        {{ outer ? '外开' : '外关' }}/{{ drawer ? '抽屉开' : '抽屉关' }}/{{
          inner ? '内开' : '内关'
        }}
      </span>
      <FitDialog v-model:open="outer" title="外层对话框" data-testid="dlg-nested-outer">
        <p class="dialog-example__text">
          依次打开抽屉与暗色内层：z-index 递增、ESC 只关最顶层、滚动锁计数恢复、焦点逐层还原。
        </p>
        <FitButton data-testid="dlg-nested-drawer-open" @click="drawer = true">打开抽屉</FitButton>
      </FitDialog>
      <FitDrawer v-model:open="drawer" title="中层抽屉" size="sm" data-testid="dlg-nested-drawer">
        <p class="dialog-example__text">中层抽屉：层级高于外层对话框。</p>
        <FitButton data-testid="dlg-nested-inner-open" @click="inner = true">
          打开暗色对话框
        </FitButton>
      </FitDrawer>
      <FitConfigProvider theme="dark">
        <FitDialog
          v-model:open="inner"
          title="暗色内层"
          width="360px"
          data-testid="dlg-nested-inner"
        >
          <p class="dialog-example__text">
            嵌套 Provider 暗色浮层：Teleport 到 body 后仍继承局部暗色主题。
          </p>
        </FitDialog>
      </FitConfigProvider>
    </div>
  </FitConfigProvider>
</template>
