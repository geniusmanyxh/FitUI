# 快速上手

## 1. 安装

FitUI 2.0 当前为 RC 本地候选（Core `2.0.0-rc.1` / AI `1.0.0-rc.1`），**尚未发布 npm**，
请以 tarball 本地安装（在 FitUI 仓库根产出 tarball，再于目标项目安装）：

```sh
# FitUI 仓库根：构建并产出 tarball
pnpm install
pnpm build
pnpm --filter @geniusmanyxh/fit-ui pack --pack-destination ../fitui-tarballs
pnpm --filter @geniusmanyxh/fit-ai pack --pack-destination ../fitui-tarballs

# 目标项目（package.json 使用 ESM，即 "type": "module"）
pnpm add vue@^3.6.0-rc.20
pnpm add -D vite@^8.4.5 @vitejs/plugin-vue@^6.1.2
pnpm add <fitui-tarballs 路径>/geniusmanyxh-fit-ui-2.0.0-rc.1.tgz
# AI 组件（可选，独立包）
pnpm add <fitui-tarballs 路径>/geniusmanyxh-fit-ai-1.0.0-rc.1.tgz
```

完整步骤与已验证消费边界（Vapor / 普通 Vue 宿主 / SSR）见[安装](/guide/installation)。

## 2. 创建 Vapor 应用入口

```ts
// main.ts
import { createVaporApp } from 'vue'
import App from './App.vue'

createVaporApp(App).mount('#app')
```

FitUI 组件全部为 Vapor 模式编译，应用入口须使用 `createVaporApp()`，
根组件 `App.vue` 同样使用 `<script setup lang="ts" vapor>`。
与既有 VDOM 应用的互操作方式见 [Vapor 渲染](/guide/vapor)。

## 3. 使用组件

默认推荐组件子路径导入：入口会自动加载公共主题、组件自身及依赖组件样式，无需手动引入主题或 `style.css`。

```vue
<script setup lang="ts" vapor>
import { FitButton } from '@geniusmanyxh/fit-ui/button'
</script>

<template>
  <FitButton color="primary">你好 FitUI</FitButton>
</template>
```

组合组件同样自动关联依赖样式，例如 `FitTable` 会加载 `FitCheckbox` / `FitEmpty` /
`FitLoading`，`FitAiChat` 会加载消息区、输入区、提示词与 Markdown 样式。

以全局配置提供者为例，注入主题模式、控件尺寸与语言：

```vue
<script setup lang="ts" vapor>
import { FitConfigProvider } from '@geniusmanyxh/fit-ui/config-provider'
</script>

<template>
  <FitConfigProvider theme="light" size="md" locale="zh-CN">
    <!-- 你的应用内容 -->
  </FitConfigProvider>
</template>
```

`FitConfigProvider` 支持嵌套局部覆盖（如子树暗色 + 自定义品牌色），详见基础组件分区。

## 其他样式方式

- 根入口命名导入 + 全量样式：`import { FitButton } from '@geniusmanyxh/fit-ui'` 与 `import '@geniusmanyxh/fit-ui/style'`。
- 全量注册：`@geniusmanyxh/fit-ui/full` 注册全部组件并引入全量样式。
- 主题定制：`@geniusmanyxh/fit-ui/theme` 仅包含公共主题令牌，不包含组件样式。
- Vapor 自动导入插件：`@geniusmanyxh/fit-ui/vite` 自动注入组件导入并加载对应及依赖样式。

## 下一步

- [基础组件总览](/components/)
- [订单管理参考应用](/guide/reference-app)
- [暗色模式](/theme/dark-mode)
- [Vapor 渲染](/guide/vapor)
