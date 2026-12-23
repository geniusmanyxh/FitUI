<script setup lang="ts" vapor>
withDefaults(defineProps<{ label?: string }>(), { label: 'auto-import-ok' })
</script>

<template>
  <span class="fit-autoimport-probe">{{ label }}</span>
</template>
