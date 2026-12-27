# 安装（基础组件）

```sh
pnpm add @geniusmanyxh/fit-ui
```

## 环境要求

- Vue `^3.6.0-rc.20`（Vapor 模式）
- Node.js 24+ / Vite 8

## 引入方式

默认推荐组件子路径导入，自动加载公共主题、自身及依赖组件样式：

```vue
<script setup lang="ts" vapor>
import { FitButton } from '@geniusmanyxh/fit-ui/button'
</script>

<template>
  <FitButton color="primary">你好 FitUI</FitButton>
</template>
```

组合组件自动带上依赖样式，例如 `FitTable` 自动加载 `FitCheckbox` / `FitEmpty` /
`FitLoading`，`FitDialog` / `FitDrawer` 自动加载 `FitButton`，`FitInput` 自动加载 `FitIcon`。

其他方式：

```ts
// 根入口命名导入 + 全量样式
import { FitConfigProvider } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style'

// 全量注册 + 全量样式
import FitUI from '@geniusmanyxh/fit-ui/full'

// 仅公共主题令牌（主题定制）
import '@geniusmanyxh/fit-ui/theme'
```

Vapor 自动导入插件（`@geniusmanyxh/fit-ui/vite`）与 Resolver（`FitUIResolver`）同样按组件子路径自动关联样式，通用步骤见 [指南 · 安装](/guide/installation)。
