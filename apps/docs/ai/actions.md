# FitAiActions 消息操作条

消息操作条用于 AI 回复下方的快捷操作：复制、重试、赞/踩反馈与自定义操作。组件为受控交互组件：
复制使用 `navigator.clipboard?.writeText(content)` 并在成功后短暂显示「已复制」状态；反馈经
`v-model:feedback` 受控回流（再次点击当前已选反馈取消并 emit `null`）；模型请求、重试逻辑与
业务操作均由应用层负责。

## 安装及导入

```ts
import { FitAiActions } from '@geniusmanyxh/fit-ai/actions'
```

子路径入口自动加载公共主题与自身样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitAiActions } from '@geniusmanyxh/fit-ai'
import '@geniusmanyxh/fit-ai/style'
```

## 基础用法

<DemoFrame demo="ai/actions/basic" title="基础用法" />

`content` 为待复制文本；`copyable` / `retryable` / `feedbackable` 默认均为 `true`。
`content` 为空、纯空白或未提供时复制按钮**隐藏**（其余操作不受影响）。
复制成功 emit `copy { text, ok: true }` 并在 1800ms 后恢复状态；剪贴板不可用或写入失败时
emit `copy { text, ok: false }`，不抛出错误。状态文案经 `role="status"` + `aria-live="polite"`
播报，计时器在重复点击与卸载时清理。`disabled` 禁用全部操作（含自定义操作与默认插槽）。

## 反馈状态

<DemoFrame demo="ai/actions/feedback" title="赞 / 踩反馈" />

`feedback` 受控（`'up' | 'down' | null`，默认 `null`），支持 `v-model:feedback`。
点击赞/踩时同时 emit `update:feedback` 与 `feedback`；点击当前已选反馈取消并 emit `null`。
反馈按钮为原生 `<button>`，通过 `aria-pressed` 暴露选中态。

## 自定义操作与插槽

<DemoFrame demo="ai/actions/custom" title="自定义操作" />

`actions` 接收 `FitAiActionItem[]`（`id` / `label` 必填，`disabled` / `danger` 可选），
渲染在内置按钮之后，点击 emit `action` 整项；`danger` 使用错误色强调，单项 `disabled`
与全局 `disabled` 均会阻止触发。`default` 插槽渲染在全部按钮之后，作用域暴露
`{ disabled: boolean; size: FitAiActionsSize }`，可用于放置额外操作按钮。

## Props

| 属性         | 说明                                         | 类型                     | 默认值                                                           |
| ------------ | -------------------------------------------- | ------------------------ | ---------------------------------------------------------------- |
| content      | 待复制文本；为空/纯空白/未提供时隐藏复制按钮 | `string`                 | —                                                                |
| copyable     | 是否显示复制按钮                             | `boolean`                | `true`                                                           |
| retryable    | 是否显示重试按钮                             | `boolean`                | `true`                                                           |
| feedbackable | 是否显示赞/踩反馈按钮                        | `boolean`                | `true`                                                           |
| feedback     | 当前反馈（受控，支持 v-model:feedback）      | `'up' \| 'down' \| null` | `null`                                                           |
| actions      | 自定义操作列表                               | `FitAiActionItem[]`      | —                                                                |
| disabled     | 禁用全部操作（含自定义操作与默认插槽）       | `boolean`                | `false`                                                          |
| size         | 尺寸档位                                     | `'sm' \| 'md' \| 'lg'`   | `'md'`（可继承全局配置）                                         |
| label        | 操作组无障碍名称（根节点 aria-label）        | `string`                 | —（AI 语言字典：zh-CN `'消息操作'` / en-US `'Message actions'`） |

### FitAiActionItem

| 字段     | 说明                       | 类型      |
| -------- | -------------------------- | --------- |
| id       | 唯一标识                   | `string`  |
| label    | 按钮文案（可访问名称）     | `string`  |
| disabled | 禁用单项（可选）           | `boolean` |
| danger   | 危险操作错误色强调（可选） | `boolean` |

生效值优先级：显式 props > FitConfigProvider（仅 size）> 组件默认。

## Events

| 事件            | 说明                                                    | 回调参数                                   |
| --------------- | ------------------------------------------------------- | ------------------------------------------ |
| copy            | 点击复制（成功或不可用/失败均触发）                     | `(payload: { text: string; ok: boolean })` |
| retry           | 点击重试                                                | —                                          |
| feedback        | 反馈变化（选中/切换/取消）                              | `(value: FitAiFeedback \| null)`           |
| update:feedback | 反馈变化（v-model:feedback 回流，与 feedback 同步触发） | `(value: FitAiFeedback \| null)`           |
| action          | 点击自定义操作项（禁用项不触发）                        | `(item: FitAiActionItem)`                  |

## Slots

| 插槽    | 说明                               | 作用域参数                                      |
| ------- | ---------------------------------- | ----------------------------------------------- |
| default | 内置按钮与自定义操作之后的额外内容 | `{ disabled: boolean; size: FitAiActionsSize }` |

## Exposes

无。

## CSS Variables

| 变量                                                            | 用途                            |
| --------------------------------------------------------------- | ------------------------------- |
| `--fit-control-height-sm` / `-md` / `-lg`                       | 三档操作按钮高度                |
| `--fit-icon-size-14` / `-16` / `-20`                            | 三档图标尺寸                    |
| `--fit-radius-sm` / `--fit-radius-md`                           | 按钮圆角                        |
| `--fit-color-text-primary` / `--fit-color-text-secondary`       | 按钮文字与图标                  |
| `--fit-color-primary` / `--fit-color-primary-hover` / `-active` | 选中反馈、焦点环与危险/成功语义 |
| `--fit-color-success` / `--fit-color-danger`                    | 已复制 / 复制失败与危险操作     |
| `--fit-color-bg-surface`                                        | 选中反馈与危险操作混色背景      |
| `--fit-state-hover-bg` / `--fit-state-active-bg`                | 悬停 / 按下状态层               |
| `--fit-motion-duration-fast` / `--fit-motion-ease-standard`     | 过渡时长与缓动                  |
| `--fit-focus-ring-width` / `--fit-focus-ring-offset`            | 焦点环宽度 / 外偏移             |
| `--fit-border-width` / `--fit-space-*`                          | 边框与间距                      |

组件内部变量 `--_fit-ai-actions-*` 为实现细节，不属于公开 API。

## 无障碍

- 根节点 `role="group"` + `aria-label`（`label` prop，缺省取 AI 语言字典：zh-CN「消息操作」/
  en-US `Message actions`）。
- 所有操作均为原生 `<button type="button">`，天然进入 Tab 序列并支持 Enter/Space 触发；
  图标 `aria-hidden="true"`，按钮可访问名称取 AI 语言字典（zh-CN：复制/重试/赞/踩，
  en-US：Copy/Retry/Like/Dislike）；自定义操作以可见文案作为可访问名称。
- 反馈按钮带 `aria-pressed="true" | "false"` 表示当前选中态。
- 复制结果经常驻 `role="status"` + `aria-live="polite"` 区域播报（zh-CN「已复制」/「复制失败」，
  en-US `Copied` / `Copy failed`），约 1800ms 后清空；重复点击重置计时器，卸载清理计时器并忽略
  迟到的剪贴板结果。
- `disabled` 使用原生 `disabled` 属性；聚焦显示焦点环，动效遵守 `prefers-reduced-motion`。

## Vue 3.6 Vapor 使用说明

- 组件为纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 不使用 `h()` / VNode / `getCurrentInstance()`；`feedback` 受控，通过 `update:feedback` 回流。
- 复制经 `navigator.clipboard?.writeText` 异步执行；卸载时清理计时器并丢弃迟到的 Promise 结果。

## 源码链接

- 组件：`packages/ai/src/actions/actions.vue`
- 类型：`packages/ai/src/actions/types.ts`
- 样式：`packages/ai/src/actions/style/index.css`
- 示例：`packages/ai/src/actions/examples/`
