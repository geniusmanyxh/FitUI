# 快速上手

## 1. 安装

```sh
pnpm add @geniusmanyxh/fit-ui
```

## 2. 引入主题样式

```ts
// main.ts
import { createApp } from 'vue'
import '@geniusmanyxh/fit-ui/theme'
import App from './App.vue'

createApp(App).mount('#app')
```

## 3. 使用组件

以全局配置提供者为例，注入主题模式、控件尺寸与语言：

```vue
<script setup lang="ts">
import { FitConfigProvider } from '@geniusmanyxh/fit-ui'
</script>

<template>
  <FitConfigProvider theme="light" size="md" locale="zh-CN">
    <!-- 你的应用内容 -->
  </FitConfigProvider>
</template>
```

`FitConfigProvider` 支持嵌套局部覆盖（如子树暗色 + 自定义品牌色），详见基础组件分区。

## 下一步

- [基础组件总览](/components/)
- [暗色模式](/theme/dark-mode)
- [Vapor 渲染](/guide/vapor)
