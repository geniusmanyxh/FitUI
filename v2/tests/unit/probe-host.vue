<script setup lang="ts" vapor>
import { ref } from 'vue'
import { Probe } from '@fit-fixtures/vapor-probe'

const count = ref(5)
const pings: number[] = []

function onPing(value: number) {
  pings.push(value)
}

defineExpose({ count, pings })
</script>

<template>
  <Probe v-model="count" label="宿主" @ping="onPing">
    <template #prefix><i class="host-prefix">P</i></template>
  </Probe>
</template>
