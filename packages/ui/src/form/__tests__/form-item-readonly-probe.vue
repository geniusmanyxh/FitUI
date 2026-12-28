<script setup lang="ts" vapor>
import { hasInjectionContext, inject } from 'vue'
import { FORM_ITEM_CONTEXT_KEY } from '../context'

const ctx = hasInjectionContext() ? inject(FORM_ITEM_CONTEXT_KEY, null) : null
</script>

<template>
  <span class="readonly-probe">{{ ctx?.readonly.value }}</span>
</template>
