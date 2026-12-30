# FitAiToolCall 工具调用

`FitAiToolCall` 展示业务提供的工具调用信息：工具名、可选标题、调用状态
（`pending` / `running` / `success` / `error`）、参数、结果与错误摘要。组件不执行工具、
不请求模型；参数/结果/错误一律按纯文本安全渲染（等宽代码样式），禁止 HTML 注入。
明暗主题随语义变量自动切换。

## 安装及导入

```ts
import { FitAiToolCall } from '@geniusmanyxh/fit-ai/tool-call'
import type { FitAiToolCallProps } from '@geniusmanyxh/fit-ai'
```

子路径入口自动加载公共主题与自身样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitAiToolCall } from '@geniusmanyxh/fit-ai'
import '@geniusmanyxh/fit-ai/style'
```

## 基础用法

<DemoFrame demo="ai/tool-call/basic" title="基础用法" />

`name` 为必填工具名（同时作为根节点 `aria-label` 的一部分与默认标题）；`title` 提供时作为
主标题展示，并在与 `name` 不同时以等宽标签展示工具名。`status` 缺省为 `'pending'`。
`open` 未提供时：`error` 默认展开、其余状态默认收起；用户点击折叠按钮后由组件内部接管，
同时 emit `update:open` 与 `toggle`（载荷均为新的展开布尔值）。无参数、无结果、无错误且无
`arguments`/`result` 插槽时仅渲染最小头部（图标、标题、状态与重试区），不渲染折叠按钮与面板。

## 四种状态与错误重试

<DemoFrame demo="ai/tool-call/status" title="pending / running / success / error" />

状态始终以可读文本呈现（不只依赖颜色）：`等待执行` / `执行中…` / `执行成功` / `执行失败`
（en-US：`Pending` / `Running…` / `Succeeded` / `Failed`），并处于
`role="status"` / `aria-live="polite"` 区域。`status` 为 `error` 时头部操作区渲染内置
「重试」按钮，点击 emit `retry`（无载荷）；非错误状态不渲染重试按钮。错误详情在面板内以
等宽纯文本展示（`错误` 区块）。

## 受控折叠与长内容滚动

<DemoFrame demo="ai/tool-call/collapsible" title="v-model:open 与长内容" />

通过 `v-model:open` 可受控控制展开状态（外部按钮同样生效）。参数、结果与错误使用
`<pre><code>` 等宽纯文本渲染，`max-height` 限制高度并支持纵向滚动（`tabindex="0"` 可键盘滚动），
长内容换行不破版。未受控且用户尚未点击时，`success → error` 会自动展开；用户点击后保持用户选择。

## 插槽自定义

<DemoFrame demo="ai/tool-call/slots" title="icon / arguments / result / actions 插槽" />

- `icon` 插槽替换状态图标（外层容器仍 `aria-hidden="true"`），作用域 `{ status, toolName }`。
- `arguments` 插槽替换参数默认 `<pre><code>` 渲染，作用域 `{ arguments, toolName }`；即使
  `arguments` 为空，提供该插槽仍渲染参数区块。
- `result` 插槽替换结果默认 `<pre><code>` 渲染，作用域 `{ result, status, toolName }`；
  即使 `result` 为空，提供该插槽仍渲染结果区块。
- `actions` 插槽位于头部操作区（内置重试按钮之后），作用域 `{ status, toolName, retry }`；
  `retry()` 在 `error` 状态触发 `retry` 事件。

## Props

| 属性      | 说明                                               | 类型                  | 默认值                                                             |
| --------- | -------------------------------------------------- | --------------------- | ------------------------------------------------------------------ |
| name      | 工具名称（必填；根节点无障碍名称与默认标题）       | `string`              | 必填                                                               |
| title     | 展示标题（可选；与 name 不同时同时展示工具名标签） | `string`              | —                                                                  |
| status    | 调用状态（pending / running / success / error）    | `FitAiToolCallStatus` | `'pending'`                                                        |
| arguments | 参数文本（纯文本等宽渲染）                         | `string`              | —                                                                  |
| result    | 结果文本（纯文本等宽渲染）                         | `string`              | —                                                                  |
| error     | 错误文本（纯文本等宽渲染；error 状态展示重试按钮） | `string`              | —                                                                  |
| open      | 是否展开（受控，支持 `v-model:open`）              | `boolean`             | —（未提供时 `error` 默认展开、其余默认收起，用户点击后由内部接管） |

## Events

| 事件        | 说明                         | 回调参数          |
| ----------- | ---------------------------- | ----------------- |
| update:open | 折叠按钮切换（v-model 回流） | `(open: boolean)` |
| toggle      | 折叠按钮切换（新的展开态）   | `(open: boolean)` |
| retry       | 点击错误状态下的重试按钮     | —                 |

## Slots

| 插槽      | 说明                                       | 作用域参数                                                             |
| --------- | ------------------------------------------ | ---------------------------------------------------------------------- |
| icon      | 自定义状态图标                             | `{ status: FitAiToolCallStatus; toolName: string }`                    |
| arguments | 自定义参数区内容（替换默认 `<pre><code>`） | `{ arguments?: string; toolName: string }`                             |
| result    | 自定义结果区内容（替换默认 `<pre><code>`） | `{ result?: string; status: FitAiToolCallStatus; toolName: string }`   |
| actions   | 头部操作区额外内容（内置重试按钮之后）     | `{ status: FitAiToolCallStatus; toolName: string; retry: () => void }` |

## Exposes

无。

## CSS Variables

| 变量                                                                 | 用途                                               |
| -------------------------------------------------------------------- | -------------------------------------------------- |
| `--fit-color-bg-surface` / `--fit-color-bg-page`                     | 根容器与重试按钮背景 / 代码区与工具名标签背景      |
| `--fit-color-border` / `--fit-color-border-control`                  | 根容器、面板与代码区描边 / 重试按钮描边            |
| `--fit-color-text-primary` / `--fit-color-text-secondary`            | 标题与代码文本 / 辅助标签与状态                    |
| `--fit-color-primary` / `--fit-color-success` / `--fit-color-danger` | running / success / error 状态色、焦点环与错误描边 |
| `--fit-control-height-sm`                                            | 折叠按钮与重试按钮最小高度                         |
| `--fit-icon-size-14` / `--fit-icon-size-16`                          | 重试图标 / 状态图标与折叠箭头                      |
| `--fit-radius-md` / `--fit-radius-sm` / `--fit-radius-pill`          | 根容器 / 折叠按钮、代码区与重试按钮 / 工具名标签   |
| `--fit-text-body-*` / `--fit-text-aux-*`                             | 正文 / 状态、标签与代码排版                        |
| `--fit-font-family-code`                                             | 参数/结果/错误代码区与工具名标签等宽字体           |
| `--fit-font-weight-medium`                                           | 标题与区块标签字重                                 |
| `--fit-motion-duration-fast` / `--fit-motion-duration-spin`          | 过渡时长 / running 旋转时长                        |
| `--fit-motion-ease-standard` / `--fit-motion-ease-linear`            | 过渡缓动 / 旋转缓动                                |
| `--fit-state-hover-bg` / `--fit-state-active-bg`                     | 折叠按钮悬停 / 按下状态层                          |
| `--fit-focus-ring-width` / `--fit-focus-ring-offset`                 | 焦点环宽度 / 外偏移                                |
| `--fit-border-width` / `--fit-space-*`                               | 边框与间距                                         |

组件内部变量 `--_fit-ai-tool-call-*` 为实现细节，不属于公开 API。

## 无障碍

- 根节点为 `<section>` 并带 `aria-label`（语言字典 `工具调用 <name>` / `Tool call <name>`）；
  折叠按钮为原生 `<button type="button">`，带 `aria-expanded` 与 `aria-controls` 关联面板 id，
  面板收起时使用 `hidden` 属性（仍保留在 DOM 中保证 `aria-controls` 有效）。
- 状态区域常驻 `role="status"` 与 `aria-live="polite"`；状态始终带可读文本，不只依赖颜色。
- 参数、结果与错误使用 `<pre tabindex="0"><code>`，可键盘聚焦滚动；错误区块标签使用危险色。
- 重试按钮为原生按钮并带可读文案（「重试」/ `Retry`）；图标 `aria-hidden="true"`。
- 聚焦显示焦点环；`running` 旋转指示与过渡在 `prefers-reduced-motion: reduce` 下关闭。
- 组件不发起网络请求、不使用 `v-html`；参数/结果/错误/工具名均按纯文本渲染。

## Vue 3.6 Vapor 使用说明

- 组件为纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 不使用 `h()` / VNode / `getCurrentInstance()` / `v-html`；`open` 受控经 `update:open` 回流
  （不使用 `defineModel()`）；无计时器、无全局监听，无卸载清理负担。

## 源码链接

- 组件：`packages/ai/src/tool-call/tool-call.vue`
- 类型：`packages/ai/src/tool-call/types.ts`
- 样式：`packages/ai/src/tool-call/style/index.css`
- 示例：`packages/ai/src/tool-call/examples/`
