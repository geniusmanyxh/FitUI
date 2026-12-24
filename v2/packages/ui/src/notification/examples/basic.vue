<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitButton } from '../../button'
import { FitConfigProvider } from '../../config-provider'
import { FitNotificationHost, useNotification } from '../index'

const { notification, success, closeAll } = useNotification()

const clickCount = ref(0)
</script>

<template>
  <FitConfigProvider>
    <div class="notification-example">
      <div class="notification-example__actions">
        <FitButton
          data-testid="notify-open"
          @click="notification({ title: '通知标题', content: '这是一条通知正文，支持较长文本。' })"
        >
          打开通知
        </FitButton>
        <FitButton
          color="success"
          data-testid="notify-success"
          @click="success({ title: '操作成功', content: '数据已保存。' })"
        >
          成功通知
        </FitButton>
        <FitButton
          data-testid="notify-click"
          @click="
            notification({
              content: '点击本条通知触发 onClick',
              duration: 0,
              onClick: () => clickCount++,
            })
          "
        >
          可点击通知
        </FitButton>
        <FitButton data-testid="notify-close-all" @click="closeAll()">全部关闭</FitButton>
      </div>
      <p class="notification-example__state" data-testid="notify-click-count">
        通知点击次数：{{ clickCount }}
      </p>
      <!-- 宿主显式挂载：置于 Provider 子树内继承主题/品牌色（ADR-005 第 3 节） -->
      <FitNotificationHost />
    </div>
  </FitConfigProvider>
</template>

<style>
.notification-example__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fit-space-8);
}
.notification-example__state {
  margin: var(--fit-space-12) 0 0;
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-font-size-aux);
  line-height: var(--fit-line-height-aux);
}
</style>
