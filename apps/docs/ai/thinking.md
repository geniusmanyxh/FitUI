# FitAiThinking 思考过程摘要

`FitAiThinking` 展示业务提供的公开思考进度与摘要：仅渲染传入的 `title` / `content` / `steps`
与插槽内容，**不请求模型、不读取或暴露隐藏推理内容**。模型调用与推理过程由应用层负责，
组件只负责可折叠展示、状态呈现与无障碍播报。明暗主题随语义变量自动切换。

## 安装及导入

```ts
import { FitAiThinking } from '@geniusmanyxh/fit-ai/thinking'
import type { FitAiThinkingStep } from '@geniusmanyxh/fit-ai'
```

子路径入口自动加载公共主题与自身样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitAiThinking } from '@geniusmanyxh/fit-ai'
import '@geniusmanyxh/fit-ai/style'
```

## 基础用法

<DemoFrame demo="ai/thinking/basic" title="基础用法" />

`content` 为公开摘要文本（纯文本渲染并保留换行），`duration` 为毫秒用时（格式化为
「用时 1.2 秒」/ `Took 1.2s`，负数或非有限值不展示）。`status` 缺省为 `'done'`；
`open` 未提供时：`running` 默认展开、其余状态默认收起；用户点击折叠按钮后由组件内部接管，
同时 emit `update:open` 与 `toggle`（载荷均为新的展开布尔值）。无 `content`、无 `steps`
且无 `default` 插槽时仅渲染最小头部（标题、状态指示与状态播报），不渲染折叠按钮与面板。

## 步骤列表

<DemoFrame demo="ai/thinking/steps" title="steps 步骤状态" />

`steps` 渲染为有序列表（`<ol>` / `<li>`），每步包含状态图标（`aria-hidden`）、文案与
状态文本（不只依赖颜色）。步骤 `status` 缺省时继承组件 `status`；`content` 与 `steps`
可同时提供，摘要在前、步骤在后。

## 受控折叠与状态切换

<DemoFrame demo="ai/thinking/collapsible" title="v-model:open 与 status" />

通过 `v-model:open` 可受控控制展开状态（外部按钮同样生效）；`status` 在
`pending` / `running` / `done` / `error` 间切换时更新状态图标、状态文案与
`role="status"` 播报。未受控且用户尚未点击时，`running → done` 会自动收起；用户点击后
保持用户选择。

## 插槽自定义

<DemoFrame demo="ai/thinking/slots" title="title / status / default 插槽" />

- `title` 插槽位于折叠按钮内，作用域 `{ title, status, open }`；根节点 `aria-label` 始终取
  `title` prop 或语言字典，不解析插槽文本，自定义标题时请同时传入 `title` prop 保持可访问名称一致。
- `status` 插槽替换状态区域内容（仍处于 `role="status"` / `aria-live="polite"` 区域），
  作用域 `{ status }`。
- `default` 插槽替换默认摘要与步骤内容，作用域 `{ content, steps, status }`。

## Props

| 属性     | 说明                                             | 类型                  | 默认值                                                               |
| -------- | ------------------------------------------------ | --------------------- | -------------------------------------------------------------------- |
| title    | 标题（根节点 `aria-label` 与默认标题）           | `string`              | —（AI 语言字典：zh-CN `'思考过程'` / en-US `'Thinking'`）            |
| content  | 公开摘要文本（纯文本，保留换行）                 | `string`              | —                                                                    |
| steps    | 公开步骤列表（纯文本；步骤状态缺省继承组件状态） | `FitAiThinkingStep[]` | —                                                                    |
| status   | 整体状态（pending / running / done / error）     | `FitAiThinkingStatus` | `'done'`                                                             |
| open     | 是否展开（受控，支持 `v-model:open`）            | `boolean`             | —（未提供时 `running` 默认展开、其余默认收起，用户点击后由内部接管） |
| duration | 用时（毫秒；负数与非有限值不展示）               | `number`              | —                                                                    |

### FitAiThinkingStep

| 字段   | 说明                                  | 类型                  |
| ------ | ------------------------------------- | --------------------- |
| id     | 唯一标识（列表 key）                  | `string`              |
| label  | 步骤文案（纯文本渲染）                | `string`              |
| status | 步骤状态（可选，缺省继承组件 status） | `FitAiThinkingStatus` |

## Events

| 事件        | 说明                         | 回调参数          |
| ----------- | ---------------------------- | ----------------- |
| update:open | 折叠按钮切换（v-model 回流） | `(open: boolean)` |
| toggle      | 折叠按钮切换（新的展开态）   | `(open: boolean)` |

## Slots

| 插槽    | 说明                              | 作用域参数                                                                      |
| ------- | --------------------------------- | ------------------------------------------------------------------------------- |
| title   | 自定义标题内容                    | `{ title: string; status: FitAiThinkingStatus; open: boolean }`                 |
| status  | 自定义状态区域内容                | `{ status: FitAiThinkingStatus }`                                               |
| default | 自定义摘要/步骤内容（替换默认体） | `{ content?: string; steps: FitAiThinkingStep[]; status: FitAiThinkingStatus }` |

## Exposes

无。

## CSS Variables

| 变量                                                                 | 用途                                  |
| -------------------------------------------------------------------- | ------------------------------------- |
| `--fit-color-bg-surface` / `--fit-color-bg-page`                     | 根容器背景 / 自定义插槽背景参考       |
| `--fit-color-border`                                                 | 根容器与面板分隔线                    |
| `--fit-color-text-primary` / `--fit-color-text-secondary`            | 正文 / 用时、辅助说明与待处理状态     |
| `--fit-color-primary` / `--fit-color-success` / `--fit-color-danger` | running / done / error 状态色与焦点环 |
| `--fit-control-height-sm`                                            | 折叠按钮最小高度                      |
| `--fit-icon-size-16` / `--fit-icon-size-20`                          | 步骤图标与折叠箭头 / 状态指示器       |
| `--fit-radius-md` / `--fit-radius-sm`                                | 根容器 / 折叠按钮与步骤图标           |
| `--fit-text-body-*` / `--fit-text-aux-*`                             | 正文 / 用时、状态与步骤状态排版       |
| `--fit-font-weight-medium`                                           | 标题与步骤状态字重                    |
| `--fit-motion-duration-fast` / `--fit-motion-duration-spin`          | 过渡时长 / running 旋转时长           |
| `--fit-motion-ease-standard` / `--fit-motion-ease-linear`            | 过渡缓动 / 旋转缓动                   |
| `--fit-state-hover-bg` / `--fit-state-active-bg`                     | 折叠按钮悬停 / 按下状态层             |
| `--fit-focus-ring-width` / `--fit-focus-ring-offset`                 | 焦点环宽度 / 外偏移                   |
| `--fit-border-width` / `--fit-space-*`                               | 边框与间距                            |

组件内部变量 `--_fit-ai-thinking-*` 为实现细节，不属于公开 API。

## 无障碍

- 根节点为 `<section>` 并带 `aria-label`（`title` prop 或语言字典）；折叠按钮为原生
  `<button type="button">`，带 `aria-expanded` 与 `aria-controls` 关联面板 id，面板收起时使用
  `hidden` 属性（仍保留在 DOM 中保证 `aria-controls` 有效）。
- 状态区域常驻 `role="status"` 与 `aria-live="polite"`，状态文案变化（如「已完成」/「思考失败」）
  会被读屏播报；状态不只依赖颜色，始终带可读文本。
- 步骤列表使用 `<ol>` / `<li>`；步骤图标 `aria-hidden="true"`，每步状态同时以文案呈现。
- 折叠按钮支持 Enter/Space；聚焦显示焦点环；`running` 旋转指示在
  `prefers-reduced-motion: reduce` 下关闭动画。
- 组件不发起网络请求、不使用 `v-html`；摘要与步骤文案均按纯文本渲染。

## Vue 3.6 Vapor 使用说明

- 组件为纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 不使用 `h()` / VNode / `getCurrentInstance()` / `v-html`；`open` 受控经 `update:open` 回流
  （不使用 `defineModel()`）；无计时器、无全局监听，无卸载清理负担。

## 源码链接

- 组件：`packages/ai/src/thinking/thinking.vue`
- 类型：`packages/ai/src/thinking/types.ts`
- 样式：`packages/ai/src/thinking/style/index.css`
- 示例：`packages/ai/src/thinking/examples/`
