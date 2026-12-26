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

AI 组件单独安装：

```sh
pnpm add @geniusmanyxh/fit-ai
```

## 引入样式

组件样式基于深海青设计令牌，需要引入全局主题样式：

```ts
import '@geniusmanyxh/fit-ui/theme'
```

分包安装说明见 [基础组件安装](/components/installation) 与 [AI 组件安装](/ai/installation)。
