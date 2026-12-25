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

每个组件提供独立子路径入口与样式（exports 由生成器随组件发布产出，与基础包一致）：

```ts
import { FitAiChat } from '@geniusmanyxh/fit-ai/chat'
import '@geniusmanyxh/fit-ai/chat/style.css'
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

主题样式与基础组件共用深海青设计令牌：

```ts
import '@geniusmanyxh/fit-ai/theme'
```

### 与基础组件共存（FitConfigProvider 跨包用法）

`FitConfigProvider` 属于基础包 `@geniusmanyxh/fit-ui`（AI 包不重复提供）。
需要统一控制主题 / 尺寸 / 语言时，同时安装基础包并用它包裹 AI 组件：

```sh
pnpm add @geniusmanyxh/fit-ui
```

```vue
<script setup lang="ts" vapor>
import { FitConfigProvider } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/theme'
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
