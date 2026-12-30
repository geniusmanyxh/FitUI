# FitAiBubbleList AI 消息列表

AI 会话消息列表：受控 `items` 渲染 [FitAiBubble](/ai/bubble) 列表（`ul > li` 语义，
以消息 `id` 为稳定 key，流式增量不重建既有节点）。内置**自动跟随**：新消息与
流式增量自动滚动到底；**用户主动向上滚动暂停跟随**，暂停期间出现新内容时显示
「新消息」提示按钮，点击回底并恢复跟随。支持**向上加载历史消息**（`hasMore` /
`loadingHistory` / `historyError` + `load-history`，历史 prepend 后锚定原首条可见消息
保持阅读位置）与**大规模列表分批渲染**（`renderBatchSize`，按帧补全更早消息）。
组件为纯展示受控组件：不发模型请求，流式更新与历史数据由业务驱动 `items` 即可。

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
示例给容器固定 320px 高度并描边，业务可按布局需要任意缩放高度。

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

## 向上加载历史与阅读位置保持

<DemoFrame demo="ai/bubble-list/history" title="历史加载 / 失败重试 / 位置保持" />

- **触发条件**：`hasMore` 为 `true` 时，滚动位置距顶 ≤ `historyThreshold`（默认 48px）
  自动 emit `load-history`；顶部同时渲染「加载更早消息」原生按钮，点击或键盘
  Enter/Space 同样触发。初始挂载不自动触发（先落底），由滚动或点击发起。
- **防重复与 loading 态**：`loadingHistory` 为受控加载态——为 `true` 时顶部显示
  `role="status"` 加载文案（`aria-busy="true"`）并阻止自动/手动重复触发；
  一次触发后需滚动离开顶部阈值、或加载完成使滚动位置离开阈值后才可再次自动触发。
- **失败与重试**：`historyError` 为受控失败态——为 `true` 时显示 `role="alert"`
  失败文案与「重试加载历史消息」按钮，并暂停自动触发（避免失败循环）；点击重试
  再次 emit `load-history`。业务在重试前应将 `historyError` 置 `false`、
  `loadingHistory` 置 `true`。
- **prepend 位置保持**：历史消息前插（`items` 长度增加、原首条消息仍在列表中且
  首条 id 变化）时，组件在 DOM 更新前捕获原首条可见消息项，更新后按其在滚动
  容器内的视口位移补偿 `scrollTop`，原阅读位置保持不变；稳定 key 复用既有节点。
  前插期间不会误显示「新消息」按钮，也不会改变 `follow-change` 跟随状态；
  若同时追加了新消息且处于暂停态，则仍显示「新消息」按钮。跟随态下前插保持落底。
- 显式补偿基于 DOM 更新前后的视口矩形差值，与浏览器原生滚动锚定（支持时）自然
  协同：原生锚定已补偿时差值约为 0，组件不再重复补偿；不支持原生锚定的浏览器
  由组件显式补偿保持位置。

## 大规模列表分批渲染

<DemoFrame demo="ai/bubble-list/batch" title="分批渲染（240 条 / 批量 30）" />

- `renderBatchSize` 为 `0`（默认）时一次性渲染全部 `items`，与既有行为完全一致。
- `renderBatchSize > 0` 且 `items.length > renderBatchSize` 时，初始仅渲染末尾
  `renderBatchSize` 条消息；更早消息每帧补全一批（`requestAnimationFrame`，
  不可用时回退 `setTimeout(16)`），直至全部进入 DOM。补全过程若处于跟随态则
  持续保持底部；若已上滚暂停则同样锚定首条可见消息保持阅读位置，且不显示
  「新消息」按钮。稳定 key 保证已渲染节点不重建；卸载时取消挂起帧/定时器。
- 新追加的消息立即进入已渲染窗口；列表替换（会话切换）或缩短时重新按末尾
  批量计算窗口并继续补全。
- 建议长会话（数千条）配合 `hasMore` 历史分页使用：数据仍由业务分页持有，
  渲染侧按帧分批避免首屏一次性长时间阻塞。

## 可变高度测量与虚拟列表决策

在可变高度消息（1–9 段）基准中实测（`apps/benchmark/run-bubble-list-perf.mjs`）：
1000 条消息同步挂载约 95–100ms、3000 条约 285–295ms、5000 条约 476–478ms（DOM 节点分别约
1.9 万 / 5.7 万 / 9.5 万）；仅滚动时 1000/3000 条均稳定 60fps（帧间隔 16.67ms）；
滚动并同时流式增量时 1000 条平均 18.89ms、3000 条平均 26.11ms（局部长帧）。
结论：**本轮不引入虚拟列表**——现有 `role="log"` 完整 `ul > li` 语义、读屏全量
播报、键盘可达、稳定 key、历史 prepend 锚定与既有性能场景（要求挂载后全量节点）
均依赖完整 DOM；通过 `hasMore` 历史分页 + `renderBatchSize` 分批渲染控制首屏
成本，1000–3000 条典型长会话滚动仍可用。虚拟列表留作后续显式 opt-in 增强，
详细测量与决策依据见 A08 交付报告。

## Props

| 属性             | 说明                                                                                       | 类型             | 默认值                                                        |
| ---------------- | ------------------------------------------------------------------------------------------ | ---------------- | ------------------------------------------------------------- |
| items            | 消息列表（受控）：以消息 id 为稳定 key，流式增量不重建节点                                 | `FitAiMessage[]` | 必填                                                          |
| label            | 可访问名称（滚动容器 aria-label）                                                          | `string`         | —（AI 语言字典：zh-CN `'消息列表'` / en-US `'Message list'`） |
| followThreshold  | 回底判定阈值（px）：距底 ≤ 该值视为在底部，超出暂停跟随                                    | `number`         | `24`                                                          |
| hasMore          | 是否还有更早的历史消息可加载：为 true 时渲染顶部历史加载区，接近顶部/点击触发 load-history | `boolean`        | `false`                                                       |
| loadingHistory   | 是否正在加载更早历史消息（受控）：显示加载状态并阻止重复触发                               | `boolean`        | `false`                                                       |
| historyError     | 历史消息加载是否失败（受控）：显示失败提示与重试按钮并暂停自动触发                         | `boolean`        | `false`                                                       |
| historyThreshold | 距顶部触发历史加载的阈值（px）：滚动位置 ≤ 该值触发 load-history                           | `number`         | `48`                                                          |
| renderBatchSize  | 分批渲染批量大小（条）：> 0 时初始仅渲染末尾该数量，更早消息按帧补全；0 一次性渲染全部     | `number`         | `0`                                                           |

主题不提供 prop：明暗随祖先 `data-fit-theme` 语义变量自动切换。

## Events

| 事件          | 说明                                                                 | 回调参数               |
| ------------- | -------------------------------------------------------------------- | ---------------------- |
| follow-change | 自动跟随状态变化（上滚暂停 / 回底恢复）                              | `(following: boolean)` |
| load-history  | 请求加载更早的历史消息（滚动接近顶部、点击加载按钮或失败后点击重试） | —                      |

## Slots

无（单条消息的头像/名称/内容定制见 [FitAiBubble 插槽](/ai/bubble#插槽自定义)）。

## Exposes

| 方法             | 说明                     |
| ---------------- | ------------------------ |
| scrollToBottom() | 滚动到底部并恢复自动跟随 |

## CSS Variables

| 变量                                                        | 用途                                            |
| ----------------------------------------------------------- | ----------------------------------------------- |
| `--fit-color-text-primary`                                  | 列表正文色、历史加载按钮文字色                  |
| `--fit-color-text-secondary`                                | 历史加载/加载中文案与状态文案色                 |
| `--fit-color-primary` / `--fit-color-on-primary`            | 「新消息」按钮底色/文字、焦点环                 |
| `--fit-color-primary-hover` / `--fit-color-primary-active`  | 历史加载按钮与「新消息」按钮悬停/按下边框与底色 |
| `--fit-color-bg-surface` / `--fit-color-bg-page`            | 历史加载按钮底色 / 悬停底色                     |
| `--fit-color-border-control` / `--fit-border-width`         | 历史加载按钮描边                                |
| `--fit-color-danger`                                        | 历史加载失败提示文字色                          |
| `--fit-font-family` / `--fit-text-body-size`                | 字体 / 正文字号                                 |
| `--fit-text-aux-size` / `--fit-text-aux-line-height`        | 历史加载区与按钮 / 「新消息」按钮字号行高       |
| `--fit-text-body-line-height`                               | 正文行高                                        |
| `--fit-control-height-sm`                                   | 历史加载按钮/加载中文案与「新消息」按钮高度     |
| `--fit-radius-md`                                           | 历史加载按钮与「新消息」按钮圆角                |
| `--fit-focus-ring-width` / `--fit-focus-ring-offset`        | 焦点环宽度 / 外偏移                             |
| `--fit-motion-duration-fast` / `--fit-motion-ease-standard` | 按钮过渡时长 / 缓动（reduced-motion 下关闭）    |
| `--fit-space-*`                                             | 滚动区内边距、消息间距、历史加载区间距          |

配色全部映射既有语义色变量，明暗两套自动切换，无自创色值。

## 无障碍

- 滚动容器 `role="log"` + `aria-live="polite"`：新消息与增量内容由读屏按序
  礼貌播报；`aria-label` 取 `label` prop（缺省取 AI 语言字典：zh-CN「消息列表」/ en-US `Message list`）。
- 滚动容器 `tabindex="0"` 键盘可聚焦，聚焦后可用方向键 / PageUp / PageDown
  滚动；聚焦显示焦点环。
- 列表为 `ul > li` 语义，条数可被 AT 感知；分批渲染只是分帧补全，最终仍保留
  全部消息节点，不引入虚拟列表的语义缺失；单条气泡语义见 FitAiBubble。
- 「新消息」按钮为原生 `<button type="button">`，文案取 AI 语言字典（zh-CN「新消息」/
  en-US `New messages`），天然进入 Tab 序列并支持 Enter/Space 触发；装饰性箭头 SVG `aria-hidden`。
- 历史加载区：加载态 `role="status"` 播报（zh-CN「正在加载历史消息…」/ en-US
  `Loading earlier messages…`），容器 `aria-busy` 同步；失败态 `role="alert"` 提示
  （zh-CN「历史消息加载失败」/ en-US `Failed to load earlier messages`）；加载按钮
  （「加载更早消息」/ `Load earlier messages`）与重试按钮（「重试加载历史消息」/
  `Retry loading earlier messages`）均为原生按钮，可 Tab 聚焦、Enter/Space 触发并显示焦点环。
- 卸载时清理滚动监听（`onScopeDispose`）、取消挂起的分批帧/定时器并清空锚点引用，无泄漏。

## Vue 3.6 Vapor 使用说明

- 组件为纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 不使用 `h()` / VNode / `getCurrentInstance()`；`items` 与历史/分批 props 均为受控，
  组件内部无模型请求与定时器（默认 `renderBatchSize=0` 时不调度任何帧/定时器；
  演示页的 timer 为示例自包含模拟，卸载即清理）。
- 列表 watch 只追踪列表长度、首条 id 与末条消息的 `id/content/status`（pre 阶段
  捕获锚点、post 阶段补偿，避免深 watch 全量遍历）；流式增量不整列表重建。
- 分批渲染帧回调在卸载时取消；锚点补偿使用视口矩形差值与 `scrollTop` 位移，
  不修改 DOM 结构。

## 源码链接

- 组件：`packages/ai/src/bubble-list/bubble-list.vue`
- 类型：`packages/ai/src/bubble-list/types.ts`（共享模型 `packages/ai/src/types.ts`）
- 样式：`packages/ai/src/bubble-list/style/index.css`
- 示例：`packages/ai/src/bubble-list/examples/`（`basic` / `follow` / `history` / `batch`）
