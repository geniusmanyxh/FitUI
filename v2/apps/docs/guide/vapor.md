# Vapor 渲染

FitUI 2.0 组件全部使用 Vue **Vapor 模式**编译（`<script setup lang="ts" vapor>`）：

- 无虚拟 DOM：模板编译为直接的 DOM 操作指令。
- 细粒度更新：响应式数据变化只更新绑定的 DOM 片段，不触发组件级重渲染。
- 更小运行时：不携带 VDOM diff 相关代码。

## 与 VDOM 应用互操作

Vapor 组件可以嵌入普通（VDOM）Vue 应用，反之亦然。本文档站即是一个 VDOM Vue 3.5 消费侧：

- 文档站自身使用 VitePress 默认主题（VDOM）。
- 组件演示运行在独立的 Playground（Vapor）中，通过 iframe 嵌入。
- 两者通过 `postMessage` 协议通信（就绪 / 尺寸 / 错误事件与属性 / 主题 / 重置命令）。

## 构建要求

使用支持 Vapor 的 `@vitejs/plugin-vue` 与 Vue `^3.6.0-rc.20`，在 Vite 8 下开箱即用。
