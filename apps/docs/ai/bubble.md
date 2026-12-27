# FitAiBubble AI 消息气泡

AI 会话消息气泡：`message.role` 决定布局方位（user 右 / assistant 左 /
system 居中），`message.status` 驱动状态呈现（pending 三点占位、
streaming 光标指示、error/cancelled 语义色提示，completed 无提示）。
内容默认经 [FitAiMarkdown](/ai/markdown) 渲染（安全转义 + 代码块按需
异步高亮），头像/名称/内容均可用插槽自定义。组件为纯展示受控组件：
不发模型请求，流式更新由业务驱动 `message` 即可。

## 安装及导入

```ts
import { FitAiBubble } from '@geniusmanyxh/fit-ai/bubble'
import type { FitAiMessage } from '@geniusmanyxh/fit-ai'
```

子路径入口自动加载公共主题、自身及依赖组件样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitAiBubble } from '@geniusmanyxh/fit-ai'
import '@geniusmanyxh/fit-ai/style'
```

## 角色与状态

<DemoFrame demo="ai/bubble/roles" title="角色 × 状态" />

`message` 为共享数据模型 `FitAiMessage`（`id/role/content/status?/createdAt?`）。
user 气泡右对齐（主色底、反白文字），assistant 左对齐（表面色底），
system 居中（弱化胶囊，无头像）。`status` 缺省视为 `completed`；
pending 不渲染正文、以三点占位；streaming 在正文后显示闪烁光标；
error 提示用 danger 语义色并描边气泡；cancelled 用次级文本色提示。
多条消息请用列表语义（`ul > li`）包裹，见示例源码。

## 流式受控模式

<DemoFrame demo="ai/bubble/streaming" title="流式模拟" />

业务负责模型请求：把返回的增量文本逐步写入 `message.content` 并置
`status: 'streaming'`，结束置 `completed`，失败/中断置 `error`/`cancelled`
（演示页用内联 timer 模拟三种结局）。内容经 FitAiMarkdown 增量渲染，
既有块 DOM 不重建；状态文案经 `role="status"` live region 播报。

## 插槽自定义

<DemoFrame demo="ai/bubble/slots" title="头像 / 名称 / 内容插槽" />

`avatar` 插槽替换默认头像（默认头像带 `role="img"` 可访问名；自定义
头像请自备可访问名），`name` 插槽替换默认名称（我/助手/系统），
`default` 插槽完全替换内容区（不再走 Markdown），作用域携带 `message`。

## Props

| 属性    | 说明                                          | 类型           | 默认值 |
| ------- | --------------------------------------------- | -------------- | ------ |
| message | 消息数据（受控）：role 方位 × status 状态呈现 | `FitAiMessage` | 必填   |

`FitAiMessage`：`{ id: string; role: 'user' | 'assistant' | 'system'; content: string; status?: 'pending' | 'streaming' | 'completed' | 'cancelled' | 'error'; createdAt?: number }`。

主题不提供 prop：明暗随祖先 `data-fit-theme` 语义变量自动切换。

## Events

无（纯展示受控组件，流式更新由父级驱动 `message`）。

## Slots

| 插槽    | 说明                                                                                     | 作用域参数                  |
| ------- | ---------------------------------------------------------------------------------------- | --------------------------- |
| default | 自定义内容区（替换默认 FitAiMarkdown 渲染）                                              | `{ message: FitAiMessage }` |
| avatar  | 自定义头像（需自备可访问名）                                                             | 无                          |
| name    | 自定义名称（默认取 AI 语言字典：zh-CN 我 / 助手 / 系统，en-US You / Assistant / System） | 无                          |

## Exposes

无。

## CSS Variables

| 变量                                                      | 用途                               |
| --------------------------------------------------------- | ---------------------------------- |
| `--fit-color-primary` / `--fit-color-on-primary`          | user 气泡底色/文字、streaming 光标 |
| `--fit-color-bg-surface` / `--fit-color-bg-page`          | assistant 气泡底 / system 胶囊底   |
| `--fit-color-bg-elevated`                                 | 默认头像底                         |
| `--fit-color-border`                                      | 气泡描边                           |
| `--fit-color-danger`                                      | error 提示与气泡描边               |
| `--fit-color-text-primary` / `--fit-color-text-secondary` | 正文 / 名称、cancelled 提示        |
| `--fit-font-size-body` / `--fit-font-size-aux`            | 正文 / 名称与状态字号              |
| `--fit-radius-card` / `--fit-radius-md`                   | 气泡 / system 胶囊圆角             |
| `--fit-control-height-sm`                                 | 默认头像尺寸                       |
| `--fit-border-width` / `--fit-space-*`                    | 边框与间距                         |

配色全部映射既有语义色变量，明暗两套自动切换，无自创色值。

## 无障碍

- 根元素为 `<article>`；多条消息用 `ul > li` 列表语义组织（示例已示范）。
- 默认头像 `role="img"` + `aria-label` 取 AI 语言字典（zh-CN「用户头像/助手头像/系统头像」/
  en-US `User avatar` / `Assistant avatar` / `System avatar`），装饰性字符不进入读屏。
- 角色名称与状态文案取 AI 语言字典（zh-CN：我/助手/系统，等待响应…/正在生成…/生成失败/
  已取消生成；en-US：You/Assistant/System，Waiting for response…/Generating…/Generation failed/
  Generation cancelled），经 `role="status"` live region 播报；pending 三点与 streaming 光标
  `aria-hidden`，不干扰读屏。
- 内容经 FitAiMarkdown 安全渲染（原始 HTML 转义、链接协议白名单）。
- 明暗配色由语义变量驱动，对比度达标。

## Vue 3.6 Vapor 使用说明

- 组件为纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 不使用 `h()` / VNode / `getCurrentInstance()`；`message` 为受控 prop，
  组件内部无模型请求与定时器（演示页的 timer 为示例自包含模拟）。
- 内容代码块高亮随 FitAiMarkdown 经 `import('shiki')` 按需异步加载：
  无代码块的消息流不加载 shiki。

## 源码链接

- 组件：`packages/ai/src/bubble/bubble.vue`
- 类型：`packages/ai/src/bubble/types.ts`（共享模型 `packages/ai/src/types.ts`）
- 样式：`packages/ai/src/bubble/style/index.css`
- 示例：`packages/ai/src/bubble/examples/`
