<script setup lang="ts" vapor>
import { FitButton } from '../../button'
import { FitConfigProvider } from '../../config-provider'
import { FitMessageHost, useMessage } from '../index'
import type { FitMessageHandle } from '../types'

const { message, closeAll } = useMessage()

// 句柄演示：入队返回 { close }，可随时手动关闭该条消息
let handle: FitMessageHandle | null = null
function openByHandle() {
  handle = message({ content: '由句柄控制的消息', duration: 0 })
}
function closeByHandle() {
  handle?.close()
  handle = null
}
</script>

<template>
  <FitConfigProvider>
    <div class="message-options-example">
      <div class="message-options-example__actions">
        <FitButton
          data-testid="msg-persistent"
          @click="message({ content: 'duration=0 不自动关闭', duration: 0 })"
        >
          常驻消息
        </FitButton>
        <FitButton
          data-testid="msg-grouping"
          @click="message({ content: '重复消息合并计数', grouping: true })"
        >
          合并计数
        </FitButton>
        <FitButton
          data-testid="msg-short"
          @click="message({ content: '800ms 后自动关闭', duration: 800 })"
        >
          短驻消息
        </FitButton>
        <FitButton data-testid="msg-handle-open" @click="openByHandle">句柄打开</FitButton>
        <FitButton data-testid="msg-handle-close" @click="closeByHandle">句柄关闭</FitButton>
        <FitButton data-testid="msg-options-close-all" @click="closeAll()">全部关闭</FitButton>
      </div>
      <FitMessageHost />
    </div>
  </FitConfigProvider>
</template>

<style>
.message-options-example__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fit-space-8);
}
</style>
