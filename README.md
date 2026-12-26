# FitUI

<p align="center">
  <img src="https://img.shields.io/badge/vue-3.6%20vapor-42b883" alt="vue vapor" />
  <img src="https://img.shields.io/badge/vite-8-646cff" alt="vite 8" />
  <img src="https://img.shields.io/github/license/geniusmanyxh/FitUI?color=eab308" alt="license" />
</p>

<p align="center">
  基于 Vue 3.6 Vapor + Vite 8 的现代化 UI 组件库（FitUI 2.0，深海青设计系统）
</p>

---

## 特性

- **纯 Vapor 渲染**：组件一律 `<script setup lang="ts" vapor>`，应用使用 `createVaporApp`，无 VDOM 运行时开销。
- **双包拆分**：基础组件 `@geniusmanyxh/fit-ui` 与 AI 组件 `@geniusmanyxh/fit-ai` 独立版本线，AI 包零 Core 运行时依赖。
- **深海青设计系统**：`--fit-*` 设计令牌，明暗主题 `[data-fit-theme]`，`FitConfigProvider` 全局配置。
- **按需消费**：仅 ESM；组件样式自动关联（子路径 `style.css` + 自动导入插件 / `FitUIResolver` / `FitAiResolver`）；主题显式引入 `@geniusmanyxh/fit-ui/theme`。
- **TypeScript**：strict 模式，完整类型定义与中文 JSDoc。
- **质量门禁**：单元 / 真实浏览器 e2e（Chromium、Firefox、WebKit）/ 视觉回归 / axe 无障碍 / 移动端 / 性能基准 / Tree Shaking 真实消费验证。

## 版本说明

FitUI 2.0 目前处于 **alpha 预发布阶段**：上游 Vue 3.6 仍为预发布版本
（`vue: ^3.6.0-rc.20`），现阶段仅交付本地候选版本，**尚未发布 npm**。
1.x 稳定版文档见 <http://fitui.itbooks.work>；1.x 源码保留在 `dev-vite8` 分支与 Git 历史中。

## 快速开始

```bash
pnpm add @geniusmanyxh/fit-ui
# AI 组件（可选，独立包）
pnpm add @geniusmanyxh/fit-ai
```

```vue
<script setup lang="ts" vapor>
import { FitButton } from '@geniusmanyxh/fit-ui'
</script>

<template>
  <FitButton color="primary">你好 FitUI 2.0</FitButton>
</template>
```

```ts
// main.ts —— 应用入口必须使用 Vapor
import { createVaporApp } from 'vue'
import App from './App.vue'
import '@geniusmanyxh/fit-ui/theme'

createVaporApp(App).mount('#app')
```

组件样式随按需导入自动关联；完整安装与自动导入配置见文档站「安装」与「快速开始」。

## 从 1.x 迁移

2.0 为 major 破坏性升级（Vapor / 仅 ESM / `Fit*` 命名 / 词表与类名变更等，
有效 61 项，编号 BC-01~62）。逐项迁移步骤与旧→新代码对照见文档站
「从 1.x 迁移」指南（`apps/docs/guide/migration.md`）。

## 仓库结构（I06 最终切换后）

```text
apps/        docs（VitePress 文档站）/ playground（纯 Vapor 示例）/ benchmark（性能基准）
packages/    ui / ai（公开包）+ theme / icons / composables / shared（内部包）
internal/    build / config / generators / testing
tests/       e2e / visual / accessibility / package / treeshake / perf / fixtures / unit
scripts/     verify.mjs（14 门禁串行验证）等
docs/        重构计划与 superpowers 过程档案（决策 / 报告 / 进度 / 交接）
```

## 开发

要求 Node.js 24+、pnpm 10.27.0。

```bash
pnpm install            # 仓库根工作区
pnpm dev                # Vapor Playground
pnpm docs:dev           # 文档站
pnpm build              # 构建 ui + ai 两个公开包
pnpm verify             # 14 项门禁串行验证（lint/format/typecheck/unit/build/package/treeshake/probe/playground/docs/e2e/visual/a11y）
```

贡献流程与智能体开发规范见 [CONTRIBUTING.md](./CONTRIBUTING.md) 与 [AGENTS.md](./AGENTS.md)。

## License

[ISC](./LICENSE)
