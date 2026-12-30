# FitAiSuggestion 推荐操作

推荐操作用于展示 AI 后续问题或推荐操作（一组可点击的推荐项）。组件受控消费 `items`，
点击非禁用项 emit `select` 整项数据；禁用项使用原生 `disabled` 且不触发事件。
列表采用换行布局、三档尺寸，明暗主题随语义变量自动切换。

## 安装及导入

```ts
import { FitAiSuggestion } from '@geniusmanyxh/fit-ai/suggestion'
import type { FitAiSuggestionItem } from '@geniusmanyxh/fit-ai'
```

子路径入口自动加载公共主题与自身样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitAiSuggestion } from '@geniusmanyxh/fit-ai'
import '@geniusmanyxh/fit-ai/style'
```

## 基础用法

<DemoFrame demo="ai/suggestion/basic" title="基础用法" />

`items` 接收 `FitAiSuggestionItem[]`（`id` / `label` 必填，`description` / `disabled` 可选）；
`label` 为根节点无障碍名称（缺省取语言字典），`size` 提供 `sm` / `md` / `lg` 三档并默认继承
`FitConfigProvider` 的尺寸配置。列表换行排列，窄容器下条目自动收缩换行不溢出。

## 自定义插槽与空态

<DemoFrame demo="ai/suggestion/custom" title="item / empty 插槽" />

`item` 插槽替换按钮内部内容（保留原生按钮语义、点击事件与禁用阻断），作用域提供
`{ item, index, disabled }`；`empty` 插槽在 `items` 为空时渲染空态（提供 `empty` 插槽时渲染根节点
与空态，否则空数组不渲染根节点）。自定义内容中请避免嵌套可交互元素。

## Props

| 属性  | 说明                               | 类型                    | 默认值                                                       |
| ----- | ---------------------------------- | ----------------------- | ------------------------------------------------------------ |
| items | 推荐项列表（受控）                 | `FitAiSuggestionItem[]` | 必填                                                         |
| label | 根节点无障碍名称（`role="group"`） | `string`                | —（AI 语言字典：zh-CN `'推荐操作'` / en-US `'Suggestions'`） |
| size  | 尺寸档位                           | `'sm' \| 'md' \| 'lg'`  | `'md'`（可继承全局配置）                                     |

### FitAiSuggestionItem

| 字段        | 说明                            | 类型      |
| ----------- | ------------------------------- | --------- |
| id          | 唯一标识                        | `string`  |
| label       | 按钮文案（可访问名称）          | `string`  |
| description | 辅助说明（可选）                | `string`  |
| disabled    | 禁用单项（可选，原生 disabled） | `boolean` |

## Events

| 事件   | 说明                     | 回调参数                      |
| ------ | ------------------------ | ----------------------------- |
| select | 点击非禁用推荐项（整项） | `(item: FitAiSuggestionItem)` |

## Slots

| 插槽  | 说明                                               | 作用域参数                                                        |
| ----- | -------------------------------------------------- | ----------------------------------------------------------------- |
| item  | 自定义按钮内部内容（保留按钮语义、点击与禁用阻断） | `{ item: FitAiSuggestionItem; index: number; disabled: boolean }` |
| empty | 无推荐项时的空态内容（提供时渲染根节点与空态）     | 无                                                                |

## Exposes

无。

## CSS Variables

| 变量                                                        | 用途                            |
| ----------------------------------------------------------- | ------------------------------- |
| `--fit-color-bg-surface` / `--fit-color-border-control`     | 条目背景 / 边框                 |
| `--fit-color-primary` / `-hover` / `-active`                | 悬停/按下边框与混色背景、焦点环 |
| `--fit-color-text-primary` / `--fit-color-text-secondary`   | 标题 / 说明与空态文本           |
| `--fit-control-height-sm` / `-md` / `-lg`                   | 三档条目最小高度                |
| `--fit-radius-md`                                           | 条目圆角                        |
| `--fit-text-body-*` / `--fit-text-aux-*`                    | 标题 / 说明与空态排版           |
| `--fit-font-weight-medium`                                  | 标题字重                        |
| `--fit-motion-duration-fast` / `--fit-motion-ease-standard` | 过渡时长与缓动                  |
| `--fit-focus-ring-width` / `--fit-focus-ring-offset`        | 焦点环宽度 / 外偏移             |
| `--fit-border-width` / `--fit-space-*`                      | 边框与间距                      |
| `--fit-opacity-disabled`                                    | 禁用透明度                      |

组件内部变量 `--_fit-ai-suggestion-*` 为实现细节，不属于公开 API。

## 无障碍

- 根节点 `role="group"` + `aria-label`（`label` prop，缺省取 AI 语言字典：zh-CN「推荐操作」/
  en-US `Suggestions`）；列表使用 `<ul>` / `<li>` 语义。
- 推荐项为原生 `<button type="button">`，天然进入 Tab 序列并支持 Enter/Space；禁用项使用原生
  `disabled` 属性并标记 `is-disabled`，点击被原生禁用与处理器守卫双重阻断。
- 聚焦显示焦点环；动效遵守 `prefers-reduced-motion`；空数组且未提供 `empty` 插槽时根节点不渲染。

## Vue 3.6 Vapor 使用说明

- 组件为纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 不使用 `h()` / VNode / `getCurrentInstance()` / `v-html`；`size` 经 `useConfig` 继承全局配置。

## 源码链接

- 组件：`packages/ai/src/suggestion/suggestion.vue`
- 类型：`packages/ai/src/suggestion/types.ts`
- 样式：`packages/ai/src/suggestion/style/index.css`
- 示例：`packages/ai/src/suggestion/examples/`
