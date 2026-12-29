<script setup lang="ts" vapor>
import { useLocale } from '../index'

const { locale, messages } = useLocale()
</script>

<template>
  <span class="locale-consumer">
    <i class="locale-value">{{ locale }}</i>
    <i class="locale-empty">{{ messages.empty.description }}</i>
    <i class="locale-pagination">{{ messages.pagination.ariaLabel }}</i>
  </span>
</template>
