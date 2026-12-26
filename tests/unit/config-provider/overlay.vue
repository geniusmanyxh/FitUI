<script setup lang="ts" vapor>
import { useConfig } from '../../../packages/composables/src/index'

const { teleportProps } = useConfig()
</script>

<template>
  <Teleport to="body">
    <div
      class="overlay-root"
      :data-fit-theme="teleportProps['data-fit-theme']"
      :style="teleportProps.style"
    >
      overlay
    </div>
  </Teleport>
</template>
