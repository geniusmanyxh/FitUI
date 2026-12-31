# 安装

## 环境要求

- Node.js 24+
- Vue `^3.6.0-rc.20`（需支持 Vapor 模式）
- 推荐使用 Vite 8 + `@vitejs/plugin-vue` 构建

## 安装组件库

两个包相互独立，按需安装：

::: code-group

```sh [pnpm]
pnpm add @geniusmanyxh/fit-ui
```

```sh [npm]
npm install @geniusmanyxh/fit-ui
```

:::

AI 组件独立安装：

```sh
pnpm add @geniusmanyxh/fit-ai
```

## 引入样式

FitUI 2.0 样式契约（默认推荐组件子路径）：

| 使用方式                                       | 样式行为                         | 定位     |
| ---------------------------------------------- | -------------------------------- | -------- |
| `@geniusmanyxh/fit-ui/button` 等组件子路径     | 自动加载主题、自身及依赖组件样式 | 默认推荐 |
| Vapor 自动导入插件 `@geniusmanyxh/fit-ui/vite` | 自动加载对应组件及依赖样式       | 推荐     |
| 包根命名导入 + `@geniusmanyxh/fit-ui/style`    | 全量样式                         | 手动导入 |
| `@geniusmanyxh/fit-ui/full`                    | 全量注册及全量样式               | 全量安装 |
| `@geniusmanyxh/fit-ui/theme`                   | 仅公共主题令牌                   | 主题定制 |

默认按需使用组件子路径，无需手动引入主题或 `style.css`：

```vue
<script setup lang="ts" vapor>
import { FitButton } from '@geniusmanyxh/fit-ui/button'
</script>

<template>
  <FitButton color="primary">你好 FitUI</FitButton>
</template>
```

组合组件会自动带上依赖组件样式，例如 `FitTable` 自动加载 `FitCheckbox` / `FitEmpty` /
`FitLoading`，`FitAiChat` 自动加载 `FitAiBubbleList` / `FitAiBubble` / `FitAiMarkdown` /
`FitAiSender` / `FitAiPrompts`。

根入口命名导入需要显式引入全量样式：

```ts
import { FitButton } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style'
```

`@geniusmanyxh/fit-ui/theme` 仅包含公共主题令牌，用于主题定制，不包含任何组件样式。

分包安装说明见 [基础组件安装](/components/installation) 与 [AI 组件安装](/ai/installation)。
样式不生效、按需与全量混用、peer 依赖等常见问题见[常见问题](/guide/faq)；从 1.x 升级见
[从 1.x 迁移](/guide/migration)。
