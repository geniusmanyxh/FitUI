<script setup lang="ts" vapor>
import { ref } from 'vue'

const count = ref(0)
</script>

<template>
  <main class="playground-shell">
    <h1>FitUI 2.0 Vapor Playground</h1>
    <button type="button" @click="count++">count: {{ count }}</button>
  </main>
</template>

<style scoped>
.playground-shell {
  font-family: system-ui, sans-serif;
  padding: 24px;
}
</style>
