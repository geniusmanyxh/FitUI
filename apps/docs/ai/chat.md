# FitAiChat AI 会话布局

AI 会话布局组合：消息区 + 可选提示词区 + 输入区，默认组合
[FitAiBubbleList](/ai/bubble-list) / [FitAiPrompts](/ai/prompts) /
[FitAiSender](/ai/sender)，各区域可插槽替换。布局高度受控于父级：
消息区弹性占满、滚动发生在容器内部，页面不整体溢出。
组件为受控组合布局：**不内嵌模型请求**，消息流、生成态与请求中断由业务负责。

## 安装及导入

```ts
import { FitAiChat } from '@geniusmanyxh/fit-ai/chat'
import type { FitAiMessage, FitAiPrompt } from '@geniusmanyxh/fit-ai'
```

子路径入口自动加载公共主题、自身及依赖组件样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitAiChat } from '@geniusmanyxh/fit-ai'
import '@geniusmanyxh/fit-ai/style'
```

## 基础用法

<DemoFrame demo="ai/chat/basic" title="基础会话布局" />

`v-model` 受控输入文本（透传 FitAiSender）；`submit` 事件携带 trim 后文本，
业务把用户消息与回复写入 `items` 即可。`loading` 受控：`true` 时输入区显示
停止按钮（点击 emit `stop`）。示例给根组件固定 420px 高度——组件自身
`height: 100%`，请由父级约束高度。

## 组合会话全链路

<DemoFrame demo="ai/chat/full-chat" title="模拟流式全链路" />

演示覆盖 发送 → pending → streaming 逐段增量 → completed、生成中停止 /
pending 期取消（cancelled，已产出内容保留）、错误（error，已产出内容保留）
与提示词回填，滚动跟随暂停恢复由消息区 FitAiBubbleList 提供。
模拟流为示例**内联自包含**（abort-aware delay：abort 即 clearTimeout，
卸载 abort 无悬空计时器）；业务侧把 `mockReply` 替换为真实模型请求
（SSE / fetch 流），把增量写入末条消息 `content` 并驱动 `status` / `loading`，
停止按钮接 `AbortController.abort()` 即可。

## 语言配置（FitAiConfigProvider）

<DemoFrame demo="ai/chat/locale" title="AI 独立语言配置与嵌套 Provider" />

AI 包内置独立语言配置入口 `FitAiConfigProvider`（不依赖基础包），支持 `zh-CN`（默认）与
`en-US`，未识别语言回退 `zh-CN`。`locale` 可继承上层 Provider，也可在任意子树嵌套覆盖；
运行时切换后组件文案、状态播报与 ARIA 标签响应式更新。显式传入的 `label` 等 props 优先于字典。

```ts
import { FitAiConfigProvider, useFitAiLocale } from '@geniusmanyxh/fit-ai/chat'
import type { FitAiLocale, FitAiLocaleMessages } from '@geniusmanyxh/fit-ai'

// 根入口同样导出 FitAiConfigProvider，需显式引入全量样式：
// import { FitAiConfigProvider } from '@geniusmanyxh/fit-ai'
// import '@geniusmanyxh/fit-ai/style'
```

| 属性   | 说明                                          | 类型     | 默认值                   |
| ------ | --------------------------------------------- | -------- | ------------------------ |
| locale | 语言标记：`zh-CN` / `en-US`，其余回退 `zh-CN` | `string` | 继承上层，缺省 `'zh-CN'` |

`useFitAiLocale()` 返回当前生效语言的 `{ locale, messages }`（均为 `ComputedRef`）；
`resolveFitAiLocale(locale?)` / `getFitAiLocaleMessages(locale?)` 与字典 `fitAiLocaleMessages`、
`zhCNAiLocaleMessages`、`enUSAiLocaleMessages` 从 `@geniusmanyxh/fit-ai/chat` 导出。
同时安装基础包时，`FitAiConfigProvider` 嵌套在 `FitConfigProvider` 内会继承主题、尺寸、
品牌色与 Teleport 配置，仅覆盖语言；配置上下文使用全局 Symbol 键，Core 的 `FitConfigProvider`
也可直接为 AI 组件提供语言。完整说明见 [国际化](/guide/i18n)。

## 区域插槽

三区均可替换：`messages` / `prompts` / `sender` 分别替换对应区域；
`default` 插槽**整体替换**默认三区组合（自由组合用法，布局由业务负责）。
提示词区仅在提供 `prompts` 插槽或 `prompts` 非空时渲染；
`messages` 插槽替换时 `items` 被忽略。

默认组合使用 `FitAiBubbleList` 的默认行为（自动跟随 / 上滚暂停 / 「新消息」回底）；
需要向上加载历史（`hasMore` / `loadingHistory` / `historyError` / `load-history`）
或大规模列表分批渲染（`renderBatchSize`）时，可在 `messages` 插槽内自行放置
`FitAiBubbleList` 并传入对应 props/事件，见 [FitAiBubbleList](/ai/bubble-list)。

## Props

| 属性       | 说明                                                      | 类型             | 默认值                                                          |
| ---------- | --------------------------------------------------------- | ---------------- | --------------------------------------------------------------- |
| items      | 消息列表（透传 FitAiBubbleList；messages 插槽替换时忽略） | `FitAiMessage[]` | —                                                               |
| prompts    | 提示词列表（提供且非空时渲染提示词区，透传 FitAiPrompts） | `FitAiPrompt[]`  | —                                                               |
| modelValue | 输入文本（受控 v-model，透传 FitAiSender）                | `string`         | —                                                               |
| loading    | 生成中（受控，透传 FitAiSender）：true 显示停止按钮       | `boolean`        | `false`                                                         |
| label      | 可访问名称（根 section aria-label）                       | `string`         | —（AI 语言字典：zh-CN `'AI 会话'` / en-US `'AI conversation'`） |

主题不提供 prop：明暗随祖先 `data-fit-theme` 语义变量自动切换。

## Events

| 事件              | 说明                                         | 回调参数              |
| ----------------- | -------------------------------------------- | --------------------- |
| update:modelValue | 输入值变化（v-model，来自 FitAiSender）      | `(value: string)`     |
| submit            | 发送（Enter 或点击发送；trim 后非空才触发）  | `(value: string)`     |
| stop              | 点击停止按钮（loading 时），业务负责中断请求 | —                     |
| prompt-select     | 点击提示词条目，携带整项数据                 | `(item: FitAiPrompt)` |

## Slots

| 插槽     | 说明                                              | 作用域参数 |
| -------- | ------------------------------------------------- | ---------- |
| default  | 整体替换默认三区组合（布局由业务负责）            | 无         |
| messages | 替换消息区（默认 FitAiBubbleList）                | 无         |
| prompts  | 替换提示词区（默认 FitAiPrompts；提供即渲染该区） | 无         |
| sender   | 替换输入区（默认 FitAiSender）                    | 无         |

## Exposes

无。

## CSS Variables

| 变量                                         | 用途                    |
| -------------------------------------------- | ----------------------- |
| `--fit-color-bg-page`                        | 会话容器背景            |
| `--fit-color-border` / `--fit-border-width`  | 会话容器描边            |
| `--fit-radius-card`                          | 会话容器圆角            |
| `--fit-color-text-primary`                   | 正文色                  |
| `--fit-font-family` / `--fit-font-size-body` | 字体 / 正文字号         |
| `--fit-line-height-body`                     | 正文行高                |
| `--fit-space-*`                              | 提示词区 / 输入区内边距 |

子组件（BubbleList / Prompts / Sender）各自的变量见对应文档页；
配色全部映射既有语义色变量，明暗两套自动切换，无自创色值。

## 无障碍

- 根元素为 `<section>` + `aria-label`（`label` prop，缺省取 AI 语言字典：zh-CN「AI 会话」/
  en-US `AI conversation`），构成可导航的地标区域。
- 消息区继承 FitAiBubbleList 的 `role="log"` + `aria-live="polite"` 与键盘
  可达滚动；输入区继承 FitAiSender 的 label 关联、IME 保护与状态播报；
  提示词区继承 FitAiPrompts 的原生按钮语义。
- 布局 `overflow: hidden` + 消息区 `min-height: 0`：滚动只发生在消息容器
  内部，移动端视口下页面不整体溢出。

## Vue 3.6 Vapor 使用说明

- 组件为纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 不使用 `h()` / VNode / `getCurrentInstance()`；插槽存在性经 `useSlots()`
  判定，区域替换为声明式模板分支。
- 组件内部无模型请求与定时器；full-chat 演示的模拟流为示例自包含，
  卸载时 abort 清理（abort-aware delay 范式）。

## 源码链接

- 组件：`packages/ai/src/chat/chat.vue`
- 类型：`packages/ai/src/chat/types.ts`（共享模型 `packages/ai/src/types.ts`）
- 样式：`packages/ai/src/chat/style/index.css`
- 示例：`packages/ai/src/chat/examples/`（含 `full-chat.vue` 全链路演示与 `locale.vue` 语言切换示例）
- 文案字典：`packages/ai/src/locale/messages.ts`、`packages/ai/src/locale/index.ts`
- 语言 Provider：`packages/ai/src/locale/config-provider.vue`
