# 安装（AI 组件）

```sh
pnpm add @geniusmanyxh/fit-ai
```

## 环境要求

- Vue `^3.6.0-rc.20`（Vapor 模式）
- Node.js 24+ / Vite 8

## 独立与隔离

- `@geniusmanyxh/fit-ai` 独立于基础组件库，可单独安装，不依赖 `@geniusmanyxh/fit-ui`。
- 文档导航与本站搜索完全隔离：AI 分区侧边栏只列 AI 组件，搜索默认限定 `/ai/` 路径。
- 两个包可以共存于同一应用，互不引入对方代码。

## 按需引入（Vapor，推荐）

Vapor 应用使用包内 vite 插件做自动导入。插件在 SFC **源码层**（`enforce: 'pre'`）
识别白名单标签并注入静态 import——ADR-001 第 8 条：`unplugin-vue-components`
对 Vapor codegen 不兼容，Vapor 侧禁止使用 unplugin 系自动导入。

```ts
// vite.config.ts
import vue from '@vitejs/plugin-vue'
import fitAi from '@geniusmanyxh/fit-ai/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [vue(), fitAi()],
})
```

之后模板中直接写 `<FitAiChat>` 等标签即可，无需手动 import。

### Resolver（仅限 VDOM 消费侧）

传统虚拟 DOM 应用可继续使用 `unplugin-vue-components` + 包内 Resolver：

```ts
// vite.config.ts —— 仅限 VDOM 应用；Vapor 应用必须使用上方 vite 插件
import Components from 'unplugin-vue-components/vite'
import { FitAiResolver } from '@geniusmanyxh/fit-ai/resolver'

export default {
  plugins: [Components({ resolvers: [FitAiResolver()] })],
}
```

### 手动按需（子路径）

每个组件提供独立子路径入口，自动加载公共主题、自身及依赖组件样式（如 `FitAiChat`
自动加载 `FitAiBubbleList` / `FitAiBubble` / `FitAiMarkdown` / `FitAiSender` /
`FitAiPrompts`）：

```ts
import { FitAiChat } from '@geniusmanyxh/fit-ai/chat'
```

根入口命名导入需显式引入全量样式：

```ts
import { FitAiChat } from '@geniusmanyxh/fit-ai'
import '@geniusmanyxh/fit-ai/style'
```

## 全量引入

```ts
import { createVaporApp } from 'vue'
import FitAi from '@geniusmanyxh/fit-ai/full'
import App from './App.vue'

createVaporApp(App).use(FitAi).mount('#app')
```

`full` 入口注册全部组件并引入全部样式，适合原型验证；生产应用推荐按需引入。

## 主题样式

组件子路径入口会自动加载公共主题令牌，无需单独引入。`@geniusmanyxh/fit-ai/theme`
仅包含公共主题令牌，用于主题定制，不包含组件样式；根入口命名导入需配合
`@geniusmanyxh/fit-ai/style` 全量样式。

### 语言配置（FitAiConfigProvider）

AI 包内置独立语言配置入口 `FitAiConfigProvider`，无需安装基础包即可切换 `zh-CN` / `en-US`：

```vue
<script setup lang="ts" vapor>
import { FitAiChat, FitAiConfigProvider } from '@geniusmanyxh/fit-ai/chat'
</script>

<template>
  <FitAiConfigProvider locale="en-US">
    <FitAiChat :items="items" />
  </FitAiConfigProvider>
</template>
```

### 与基础组件共存（FitConfigProvider 跨包用法）

同时安装基础包 `@geniusmanyxh/fit-ui` 时，可用 `FitConfigProvider` 统一控制主题 / 尺寸 /
品牌色 / 语言；`FitAiConfigProvider` 嵌套其中会继承主题、尺寸、品牌色与 Teleport 配置，
仅覆盖语言。配置上下文使用全局 Symbol 键，Core 的 `FitConfigProvider` 也可直接为 AI 组件提供语言：

```sh
pnpm add @geniusmanyxh/fit-ui
```

```vue
<script setup lang="ts" vapor>
import { FitConfigProvider } from '@geniusmanyxh/fit-ui/config-provider'
import { FitAiChat } from '@geniusmanyxh/fit-ai/chat'
</script>

<template>
  <FitConfigProvider theme="dark" size="md" locale="zh-CN">
    <FitAiChat>
      <!-- AI 组件继承上层配置 -->
    </FitAiChat>
  </FitConfigProvider>
</template>
```

通用安装步骤见 [指南 · 安装](/guide/installation)。
