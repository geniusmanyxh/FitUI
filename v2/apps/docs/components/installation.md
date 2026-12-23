# 安装（基础组件）

```sh
pnpm add @geniusmanyxh/fit-ui
```

## 环境要求

- Vue `^3.6.0-rc.20`（Vapor 模式）
- Node.js 24+ / Vite 8

## 引入方式

```ts
// 全量
import { FitConfigProvider } from '@geniusmanyxh/fit-ui'

// 单组件子路径
import { FitConfigProvider } from '@geniusmanyxh/fit-ui/config-provider'
```

主题样式：

```ts
import '@geniusmanyxh/fit-ui/theme'
```

按需引入与解析器配置由组件工程任务补充，通用步骤见 [指南 · 安装](/guide/installation)。
