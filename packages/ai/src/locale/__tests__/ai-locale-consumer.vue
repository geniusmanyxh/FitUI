<script setup lang="ts" vapor>
import { useConfig } from '@fit-internal/composables'
import { useFitAiLocale } from '../index'

const { locale, messages } = useFitAiLocale()
const config = useConfig()
</script>

<template>
  <span class="ai-locale-consumer">
    <i class="ai-locale-value">{{ locale }}</i>
    <i class="ai-locale-chat">{{ messages.chat.label }}</i>
    <i class="ai-locale-sender">{{ messages.sender.send }}</i>
    <i class="ai-config-size">{{ config.size.value }}</i>
    <i class="ai-config-theme">{{ config.resolvedTheme.value }}</i>
    <i class="ai-config-primary">{{ config.primaryColor.value ?? '-' }}</i>
    <i class="ai-config-teleport">{{ config.teleportProps.value['data-fit-theme'] }}</i>
  </span>
</template>
