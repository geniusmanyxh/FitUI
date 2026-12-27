# FitAiBubbleList AI 消息列表

AI 会话消息列表：受控 `items` 渲染 [FitAiBubble](/ai/bubble) 列表（`ul > li` 语义，
以消息 `id` 为稳定 key，流式增量不重建既有节点）。内置**自动跟随**：新消息与
流式增量自动滚动到底；**用户主动向上滚动暂停跟随**，暂停期间出现新内容时显示
「新消息」提示按钮，点击回底并恢复跟随。组件为纯展示受控组件：不发模型请求，
流式更新由业务驱动 `items` 即可。

## 安装及导入

```ts
import { FitAiBubbleList } from '@geniusmanyxh/fit-ai/bubble-list'
import type { FitAiMessage } from '@geniusmanyxh/fit-ai'
```

子路径入口自动加载公共主题、自身及依赖组件样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitAiBubbleList } from '@geniusmanyxh/fit-ai'
import '@geniusmanyxh/fit-ai/style'
```

## 基础用法

<DemoFrame demo="ai/bubble-list/basic" title="角色 × 状态" />

`items` 接收 `FitAiMessage[]`（共享数据模型，见 [FitAiBubble](/ai/bubble)）。
组件高度受控于父级（`height: 100%`），滚动发生在容器内部；挂载后初始自动落底。
示例给容器固定 320px 高度并描边，业务可按布局需要任意约束高度。

## 自动跟随与暂停恢复

<DemoFrame demo="ai/bubble-list/follow" title="跟随 / 暂停 / 回底" />

- **自动跟随**：新消息追加、末条消息流式增量（`content` / `status` 变化）时，
  若处于跟随态则自动滚动到底。
- **上滚暂停**：用户主动向上滚动、距底超过 `followThreshold`（默认 24px）即
  暂停跟随，期间新内容不打断阅读，改为显示「新消息」按钮。
- **回底恢复**：点击「新消息」按钮（或调用 `scrollToBottom()`）滚到底并恢复
  跟随；用户自行滚回底部（距底 ≤ 阈值）同样自动恢复。
- 跟随状态变化经 `follow-change` 事件外显（示例右上角 following / paused）。

`followThreshold` 即回底判定阈值：滚动位置距底 ≤ 该值视为"在底部"。
列表渲染以消息 `id` 为稳定 key，流式逐段更新只 patch 末条内容，
不整列表重建（500 条列表 / 1000 次增量的正式性能测量归 Q03）。

## Props

| 属性            | 说明                                                       | 类型             | 默认值                                                        |
| --------------- | ---------------------------------------------------------- | ---------------- | ------------------------------------------------------------- |
| items           | 消息列表（受控）：以消息 id 为稳定 key，流式增量不重建节点 | `FitAiMessage[]` | 必填                                                          |
| label           | 可访问名称（滚动容器 aria-label）                          | `string`         | —（AI 语言字典：zh-CN `'消息列表'` / en-US `'Message list'`） |
| followThreshold | 回底判定阈值（px）：距底 ≤ 该值视为在底部，超出暂停跟随    | `number`         | `24`                                                          |

主题不提供 prop：明暗随祖先 `data-fit-theme` 语义变量自动切换。

## Events

| 事件          | 说明                                    | 回调参数               |
| ------------- | --------------------------------------- | ---------------------- |
| follow-change | 自动跟随状态变化（上滚暂停 / 回底恢复） | `(following: boolean)` |

## Slots

无（单条消息的头像/名称/内容定制见 [FitAiBubble 插槽](/ai/bubble#插槽自定义)）。

## Exposes

| 方法             | 说明                     |
| ---------------- | ------------------------ |
| scrollToBottom() | 滚动到底部并恢复自动跟随 |

## CSS Variables

| 变量                                                 | 用途                             |
| ---------------------------------------------------- | -------------------------------- |
| `--fit-color-text-primary`                           | 列表正文色                       |
| `--fit-color-primary` / `--fit-color-on-primary`     | 「新消息」按钮底色/文字、焦点环  |
| `--fit-font-family` / `--fit-font-size-body`         | 字体 / 正文字号                  |
| `--fit-line-height-body` / `--fit-line-height-aux`   | 正文 / 按钮行高                  |
| `--fit-font-size-aux`                                | 「新消息」按钮字号               |
| `--fit-control-height-sm`                            | 「新消息」按钮高度               |
| `--fit-radius-md`                                    | 「新消息」按钮圆角               |
| `--fit-focus-ring-width` / `--fit-focus-ring-offset` | 焦点环宽度 / 外偏移              |
| `--fit-space-*`                                      | 滚动区内边距、消息间距、按钮间距 |

配色全部映射既有语义色变量，明暗两套自动切换，无自创色值。

## 无障碍

- 滚动容器 `role="log"` + `aria-live="polite"`：新消息与增量内容由读屏按序
  礼貌播报；`aria-label` 取 `label` prop（缺省取 AI 语言字典：zh-CN「消息列表」/ en-US `Message list`）。
- 滚动容器 `tabindex="0"` 键盘可聚焦，聚焦后可用方向键 / PageUp / PageDown
  滚动；聚焦显示焦点环。
- 列表为 `ul > li` 语义，条数可被 AT 感知；单条气泡语义见 FitAiBubble。
- 「新消息」按钮为原生 `<button type="button">`，文案取 AI 语言字典（zh-CN「新消息」/
  en-US `New messages`），天然进入 Tab 序列并支持 Enter/Space 触发；装饰性箭头 SVG `aria-hidden`。
- 卸载时清理滚动监听（`onScopeDispose`），无泄漏。

## Vue 3.6 Vapor 使用说明

- 组件为纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 不使用 `h()` / VNode / `getCurrentInstance()`；`items` 为受控 prop，
  组件内部无模型请求与定时器（演示页的 timer 为示例自包含模拟，卸载即清理）。
- 跟随 watch 只追踪列表长度与末条消息的 `id/content/status`（flush: post），
  避免深 watch 全量遍历；流式增量不整列表重建。

## 源码链接

- 组件：`packages/ai/src/bubble-list/bubble-list.vue`
- 类型：`packages/ai/src/bubble-list/types.ts`（共享模型 `packages/ai/src/types.ts`）
- 样式：`packages/ai/src/bubble-list/style/index.css`
- 示例：`packages/ai/src/bubble-list/examples/`
