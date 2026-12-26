<script setup lang="ts" vapor>
import { FitButton } from '../../button'
import { FitConfigProvider } from '../../config-provider'
import { FitNotificationHost, useNotification } from '../index'
import type { FitNotificationPosition } from '../types'

const { notification, closeAll } = useNotification()

function openAt(position: FitNotificationPosition) {
  notification({ title: position, content: `堆叠在 ${position} 象限`, position })
}
</script>

<template>
  <FitConfigProvider>
    <div class="notification-position-example">
      <div class="notification-position-example__actions">
        <FitButton data-testid="notify-top-right" @click="openAt('top-right')">右上</FitButton>
        <FitButton data-testid="notify-top-left" @click="openAt('top-left')">左上</FitButton>
        <FitButton data-testid="notify-bottom-right" @click="openAt('bottom-right')">
          右下
        </FitButton>
        <FitButton data-testid="notify-bottom-left" @click="openAt('bottom-left')">
          左下
        </FitButton>
        <FitButton data-testid="notify-pos-close-all" @click="closeAll()">全部关闭</FitButton>
      </div>
      <FitNotificationHost />
    </div>
  </FitConfigProvider>
</template>

<style>
.notification-position-example__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fit-space-8);
}
</style>
