<script setup lang="ts" vapor>
import { FitButton } from '../../button'
import { FitConfigProvider } from '../../config-provider'
import { FitMessageHost, useMessage } from '../index'

const { message, success, warning, info, danger, closeAll } = useMessage()
</script>

<template>
  <FitConfigProvider>
    <div class="message-example">
      <div class="message-example__actions">
        <FitButton data-testid="msg-open" @click="message('这是一条普通消息')">
          打开消息
        </FitButton>
        <FitButton color="success" data-testid="msg-success" @click="success('操作成功')">
          成功
        </FitButton>
        <FitButton color="warning" data-testid="msg-warning" @click="warning('注意风险')">
          警告
        </FitButton>
        <FitButton color="info" data-testid="msg-info" @click="info('仅供参考')">提示</FitButton>
        <FitButton color="danger" data-testid="msg-danger" @click="danger('操作失败')">
          危险
        </FitButton>
        <FitButton data-testid="msg-close-all" @click="closeAll()">全部关闭</FitButton>
      </div>
      <!-- 宿主显式挂载：置于 Provider 子树内继承主题/品牌色（ADR-005 第 3 节） -->
      <FitMessageHost />
    </div>
  </FitConfigProvider>
</template>

<style>
.message-example__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fit-space-8);
}
</style>
