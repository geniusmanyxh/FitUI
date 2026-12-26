# 快速上手

## 1. 安装

```sh
pnpm add @geniusmanyxh/fit-ui
```

## 2. 引入主题样式

```ts
// main.ts
import { createVaporApp } from 'vue'
import '@geniusmanyxh/fit-ui/theme'
import App from './App.vue'

createVaporApp(App).mount('#app')
```

FitUI 组件全部为 Vapor 模式编译，应用入口须使用 `createVaporApp()`，
根组件 `App.vue` 同样使用 `<script setup lang="ts" vapor>`。
与既有 VDOM 应用的互操作方式见 [Vapor 渲染](/guide/vapor)。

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
