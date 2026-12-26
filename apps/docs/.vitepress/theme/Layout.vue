<script setup lang="ts">
import { useData } from 'vitepress'
import { watchEffect } from 'vue'
import DefaultTheme from 'vitepress/theme'

const { isDark } = useData()

// 文档站自身明暗切换同步到 data-fit-theme，供深海青语义变量消费。
watchEffect(() => {
  if (typeof document === 'undefined') return
  document.documentElement.setAttribute('data-fit-theme', isDark.value ? 'dark' : 'light')
})
</script>

<template>
  <DefaultTheme.Layout />
</template>
