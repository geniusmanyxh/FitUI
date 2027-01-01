# 安装

## 版本与分发状态

FitUI 2.0 处于 **RC 本地候选阶段**：Core `@geniusmanyxh/fit-ui@2.0.0-rc.1`、
AI `@geniusmanyxh/fit-ai@1.0.0-rc.1`，**尚未发布到 npm**。当前请从 FitUI 仓库构建产物
以 tarball 本地安装；npm 正式发布由项目负责人另行决定。各版本变更见[更新日志](/changelog/)。

已验证消费边界（证据见 `docs/superpowers/reports/rc1-acceptance.md` 与
`docs/superpowers/reports/RC-compatibility-matrix.md`）：

- **Vapor 宿主**：Vapor 探针构建与 6 个参考应用（全部 Vapor 应用）e2e / 视觉 / 无障碍验证通过。
- **普通 Vue（VDOM）宿主**：真实 tarball 在独立 Vite + `@vitejs/plugin-vue` 项目中对全部公开示例
  完成生产构建与严格类型检查（`pnpm test:package`）。
- **SSR**：未提供或验证完整 SSR 渲染方案，部分能力在无 `window` / `document` 环境有降级守卫，
  详见[常见问题](/guide/faq#ssr-与构建问题)。

## 环境要求

- Node.js 24+
- Vue `^3.6.0-rc.20`（需支持 Vapor 模式）
- 推荐使用 Vite 8 + `@vitejs/plugin-vue` 构建

## tarball 本地安装（当前唯一方式）

两个包尚未发布 npm，安装流程为「仓库构建 → `pnpm pack` 产出 tarball → 目标项目安装」。

### 第一步：在 FitUI 仓库产出 tarball

```sh
pnpm install            # 仓库根安装依赖（首次）
pnpm build              # 构建两个公开包（生成 dist 与生成文件）

# 产出 tarball 到仓库外目录（目录可自定）
pnpm --filter @geniusmanyxh/fit-ui pack --pack-destination ../fitui-tarballs
pnpm --filter @geniusmanyxh/fit-ai pack --pack-destination ../fitui-tarballs
# 产出 ../fitui-tarballs/geniusmanyxh-fit-ui-2.0.0-rc.1.tgz
#      ../fitui-tarballs/geniusmanyxh-fit-ai-1.0.0-rc.1.tgz
```

### 第二步：在目标项目安装

目标项目 `package.json` 需使用 ESM（`"type": "module"`）。`<fitui-tarballs 路径>` 替换为
第一步的实际 tarball 目录（绝对或相对路径均可）：

```sh
pnpm add vue@^3.6.0-rc.20
pnpm add -D vite@^8.4.5 @vitejs/plugin-vue@^6.1.2
pnpm add <fitui-tarballs 路径>/geniusmanyxh-fit-ui-2.0.0-rc.1.tgz
# AI 组件（可选，独立包）
pnpm add <fitui-tarballs 路径>/geniusmanyxh-fit-ai-1.0.0-rc.1.tgz
```

安装后即可按下方「引入样式」使用组件子路径或自动导入插件；`peerDependencies`
（`vue`，AI 包另含可选的 Core 版本范围）由 pnpm 自动安装，上面显式安装 `vue` 仅为确定性。

npm 发布后（另行公告）将恢复常规 `pnpm add @geniusmanyxh/fit-ui` 安装方式。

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
