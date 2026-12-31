# 简介

FitUI 2.0 是基于 **Vue Vapor** 与 **Vite 8** 的组件库，采用深海青设计系统，双包独立发布：

| 包名                   | 说明                                     | 文档分区                 |
| ---------------------- | ---------------------------------------- | ------------------------ |
| `@geniusmanyxh/fit-ui` | 基础组件库（Vue Vapor）                  | [基础组件](/components/) |
| `@geniusmanyxh/fit-ai` | AI 组件库（Vue Vapor，独立于基础组件库） | [AI 组件](/ai/)          |

## 特性

- **纯 Vapor 渲染**：组件使用 `<script setup vapor>` 编译，无虚拟 DOM，细粒度响应式更新。
- **深海青设计系统**：语义化设计令牌（tokens）驱动，组件只引用语义变量，不写死色值。
- **明暗双主题**：`data-fit-theme` 属性切换，支持 `FitConfigProvider` 局部主题覆盖。
- **交互式文档**：示例通过 iframe 嵌入 Playground 实时运行，支持属性调节与主题联动。

## 下一步

- [安装](/guide/installation)
- [快速上手](/guide/quick-start)
- [订单管理参考应用](/guide/reference-app)
- [Vapor 渲染](/guide/vapor)
- [从 1.x 迁移](/guide/migration)
- [迁移参考应用](/guide/migration-example)
- [常见问题](/guide/faq)
- [已知限制](/guide/known-limitations)
- [更新日志](/changelog/)
