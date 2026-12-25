<script setup lang="ts" vapor>
// 场景 10（跨组件组合）：Message 生命周期 —— Dialog 确认触发限时 message 自动销毁、
// 常驻消息（duration=0）跨 Dialog 关闭存活、closeAll 批量清理、z-index 分配序。
import { ref } from 'vue'
import { FitButton } from '../../../../../packages/ui/src/button/index'
import { FitConfigProvider } from '../../../../../packages/ui/src/config-provider/index'
import { FitDialog } from '../../../../../packages/ui/src/dialog/index'
import { FitMessageHost, useMessage } from '../../../../../packages/ui/src/message/index'

const dialogOpen = ref(false)
const { success, message, closeAll } = useMessage()

function onConfirm() {
  success({ content: '保存成功', duration: 600 })
}
function enqueuePersistent() {
  message({ content: '待办提醒', duration: 0 })
}
</script>

<template>
  <FitConfigProvider>
    <div class="ig-msg">
      <FitButton
        color="primary"
        variant="solid"
        data-testid="ig-msg-dialog-open"
        @click="dialogOpen = true"
      >
        打开对话框
      </FitButton>
      <FitButton data-testid="ig-msg-persistent" @click="enqueuePersistent">常驻消息</FitButton>
      <FitButton data-testid="ig-msg-close-all" @click="closeAll">全部关闭</FitButton>

      <FitDialog
        v-model:open="dialogOpen"
        title="保存确认"
        width="360px"
        data-testid="ig-msg-dialog"
        @confirm="onConfirm"
      >
        <p>确认后将弹出限时成功消息。</p>
        <FitButton data-testid="ig-msg-enqueue" @click="enqueuePersistent">
          enqueue 常驻消息</FitButton
        >
      </FitDialog>

      <FitMessageHost />
    </div>
  </FitConfigProvider>
</template>

<style>
.ig-msg {
  /* FitMessageHost 为 fixed top:20px 水平居中，窄视口（390）下顶部居中的消息会遮挡
     页首按钮行，导致第二次点击「常驻消息」被消息子树拦截指针。下移按钮行避开消息堆叠区
     （top20 + 双条消息≈92 = 112 < 24+120）。仅宿主布局调整，不放宽任何断言。 */
  padding-top: 120px;
  display: flex;
  flex-wrap: wrap;
  gap: var(--fit-space-12);
  align-items: center;
}
</style>
