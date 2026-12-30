# FitAiWelcome 空会话欢迎区域

空会话欢迎区域用于 AI 对话尚未开始时的占位与引导：标题、描述、图标插画与建议入口。
组件不硬编码文案，默认标题/描述经 AI 语言字典（zh-CN / en-US）提供，可经 props 覆盖；
`icon` / `title` / `description` / `default` 插槽可分别定制内容（例如在默认插槽放置
[FitAiPrompts](/ai/prompts) 或 [FitAiSuggestion](/ai/suggestion)）。

## 安装及导入

```ts
import { FitAiWelcome } from '@geniusmanyxh/fit-ai/welcome'
```

子路径入口自动加载公共主题与自身样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitAiWelcome } from '@geniusmanyxh/fit-ai'
import '@geniusmanyxh/fit-ai/style'
```

## 基础用法

<DemoFrame demo="ai/welcome/basic" title="基础用法与文案覆盖" />

默认渲染语言字典标题（zh-CN「有什么可以帮你？」/ en-US `How can I help you?`）与描述；
传入 `title` / `description` 可覆盖文案，`description` 为空字符串且未提供 `description`
插槽时隐藏描述行。根节点为带 `aria-label`（取生效标题）的 `<section>`，标题渲染为 `<h2>`；
布局居中、最大宽度自适应，窄容器下自动换行不溢出。

## 插槽定制

<DemoFrame demo="ai/welcome/slots" title="插槽与建议入口" />

- `icon`：替换默认插画（默认 SVG 标记 `aria-hidden="true"`）。
- `title`：替换 `<h2>` 内标题文本（根节点 `aria-label` 仍取 `title` prop / 语言字典）。
- `description`：替换描述内容（提供插槽时即使 `description` 为空也渲染）。
- `default`：额外内容区，常用于放置 `FitAiPrompts` 或 `FitAiSuggestion`。

## Props

| 属性        | 说明                                 | 类型     | 默认值                                                                                                                            |
| ----------- | ------------------------------------ | -------- | --------------------------------------------------------------------------------------------------------------------------------- |
| title       | 欢迎标题（同时作为根节点无障碍名称） | `string` | —（AI 语言字典：zh-CN `'有什么可以帮你？'` / en-US `'How can I help you?'`）                                                      |
| description | 欢迎描述                             | `string` | —（AI 语言字典：zh-CN `'开始新的对话，或从下方建议快速开始。'` / en-US `'Start a new conversation or pick a suggestion below.'`） |

## Events

无。

## Slots

| 插槽        | 说明                              | 作用域参数 |
| ----------- | --------------------------------- | ---------- |
| icon        | 自定义图标 / 插画（替换默认 SVG） | 无         |
| title       | 自定义标题内容（位于 `<h2>` 内）  | 无         |
| description | 自定义描述内容（位于 `<p>` 内）   | 无         |
| default     | 额外内容区（如提示词、推荐操作）  | 无         |

## Exposes

无。

## CSS Variables

| 变量                                                      | 用途                               |
| --------------------------------------------------------- | ---------------------------------- |
| `--fit-color-primary`                                     | 默认图标前景色与图标底色混色       |
| `--fit-color-bg-surface`                                  | 图标圆形底色混色基准               |
| `--fit-color-text-primary` / `--fit-color-text-secondary` | 标题 / 描述                        |
| `--fit-space-32` / `--fit-space-48`                       | 默认图标尺寸 / 图标容器尺寸        |
| `--fit-space-*`                                           | 内边距、元素间距与额外内容区上间距 |
| `--fit-radius-circle`                                     | 图标容器圆形圆角                   |
| `--fit-text-title-*` / `--fit-text-body-*`                | 标题 / 描述排版                    |
| `--fit-font-weight-semibold`                              | 标题字重                           |

## 无障碍

- 根节点 `<section>` 带 `aria-label`（取 `title` prop 或语言字典标题），形成可访问名称完整的区域。
- 标题为 `<h2>`，描述为 `<p>`；默认插画 SVG `aria-hidden="true"` 且 `focusable="false"`。
- 自定义 `icon` 插槽如需传达语义，请由业务自行提供可访问名称；纯装饰建议保持 `aria-hidden`。
- 窄容器下标题/描述允许任意断行（`overflow-wrap: anywhere`），不产生横向溢出。

## Vue 3.6 Vapor 使用说明

- 组件为纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 不使用 `h()` / VNode / `getCurrentInstance()` / `v-html`；无内部状态、计时器与监听器。

## 源码链接

- 组件：`packages/ai/src/welcome/welcome.vue`
- 类型：`packages/ai/src/welcome/types.ts`
- 样式：`packages/ai/src/welcome/style/index.css`
- 示例：`packages/ai/src/welcome/examples/`
