# FitAiSender AI 输入框

AI 输入框用于承载对话消息输入。FitAiSender 基于原生 `<textarea>` 语义，受控 `v-model` 回流，
内置多行自适应高度、Enter 发送 / Shift+Enter 换行、中文输入法（IME）组合保护，
以及发送 / 停止按钮的受控切换（`loading` 由业务驱动，组件不发起模型请求）。

## 安装及导入

```ts
import { FitAiSender } from '@geniusmanyxh/fit-ai/sender'
```

子路径入口自动加载公共主题、自身及依赖组件样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitAiSender } from '@geniusmanyxh/fit-ai'
import '@geniusmanyxh/fit-ai/style'
```

## 基础用法

<DemoFrame demo="ai/sender/basic" title="基础用法" />

`v-model` 绑定字符串；`submit` 事件携带 trim 后的文本（空文本 / 禁用 / 生成中不发送）。
`size` 提供 sm/md/lg 三档；`disabled` 走原生属性并一并禁用发送/停止按钮；
`error` 显示错误提示并接线 `aria-invalid` / `aria-describedby`。
`autosize` 默认 `true`（1–6 行自适应），可传 `{ minRows, maxRows }` 定制，
`false` 固定 2 行；`maxlength` 为原生硬限制。

## 对话与停止

<DemoFrame demo="ai/sender/conversation" title="模拟对话" />

`loading` 为受控 prop：`true` 时发送按钮切换为停止按钮（点击 emit `stop`），
`false` 时恢复发送按钮。业务侧负责请求的发起与中断；点击停止后组件经
`role="status"` 播报「已停止生成」，重新进入生成态时清除。

## 实时 Props 调试

<DemoPanel
  demo="ai/sender/basic"
  :controls="[
    { key: 'size', label: '尺寸', type: 'select', default: 'md', options: [
      { label: 'sm', value: 'sm' }, { label: 'md', value: 'md' }, { label: 'lg', value: 'lg' }] },
    { key: 'disabled', label: '禁用', type: 'switch', default: false },
    { key: 'loading', label: '生成中', type: 'switch', default: false },
  ]"
/>

## Props

| 属性        | 说明                                                        | 类型                                                | 默认值                                                         |
| ----------- | ----------------------------------------------------------- | --------------------------------------------------- | -------------------------------------------------------------- |
| modelValue  | 输入文本（v-model）                                         | `string`                                            | `''`                                                           |
| placeholder | 占位文本                                                    | `string`                                            | —                                                              |
| disabled    | 禁用（原生 disabled，发送/停止一并禁用）                    | `boolean`                                           | `false`                                                        |
| loading     | 发送中（受控）：true 显示停止按钮，false 显示发送按钮       | `boolean`                                           | `false`                                                        |
| size        | 尺寸档位                                                    | `'sm' \| 'md' \| 'lg'`                              | `'md'`（可继承全局配置）                                       |
| autosize    | 自适应高度：true 或 `{ minRows, maxRows }`；false 固定 2 行 | `boolean \| { minRows?: number; maxRows?: number }` | `true`（1–6 行）                                               |
| maxlength   | 最大输入长度（原生 maxlength 硬限制）                       | `number`                                            | —                                                              |
| label       | 可访问名称（隐藏 label 元素 `for` 关联 textarea）           | `string`                                            | —（AI 语言字典：zh-CN `'消息输入'` / en-US `'Message input'`） |
| id          | 原生 textarea id；缺省生成稳定 id（fit-ai-sender-N）        | `string`                                            | —                                                              |
| error       | 错误信息（role=alert 播报 + aria 接线）                     | `string`                                            | —                                                              |

生效值优先级：显式 props > FitConfigProvider（仅 size）> 组件默认。

## Events

| 事件              | 说明                                        | 回调参数          |
| ----------------- | ------------------------------------------- | ----------------- |
| update:modelValue | 输入值变化（v-model；IME 组合结束后）       | `(value: string)` |
| submit            | 发送（Enter 或点击发送；trim 后非空才触发） | `(value: string)` |
| stop              | 点击停止按钮（loading 时）                  | —                 |

## Slots

无。

## Exposes

| 方法    | 说明                  |
| ------- | --------------------- |
| focus() | 聚焦内部原生 textarea |
| blur()  | 失焦内部原生 textarea |

## CSS Variables

| 变量                                                           | 用途                      |
| -------------------------------------------------------------- | ------------------------- |
| `--fit-control-height-sm` / `-md` / `-lg`                      | 三档发送/停止按钮尺寸     |
| `--fit-radius-md`                                              | 输入框与按钮圆角          |
| `--fit-color-bg-surface` / `--fit-color-border-control`        | 背景 / 边框               |
| `--fit-color-primary` / `-hover` / `-active`                   | 发送按钮与聚焦/悬停边框   |
| `--fit-color-on-primary`                                       | 发送按钮图标颜色          |
| `--fit-color-danger`                                           | 错误边框与错误提示        |
| `--fit-color-text-primary` / `--fit-color-text-secondary`      | 正文、停止按钮 / 占位文字 |
| `--fit-font-size-body` / `--fit-font-size-aux`                 | 正文 / 错误提示字号       |
| `--fit-icon-size-14` / `-16` / `-20`                           | 三档按钮图标尺寸          |
| `--fit-focus-ring-width` / `--fit-focus-ring-offset`           | 焦点环宽度 / 外偏移       |
| `--fit-border-width` / `--fit-space-*` / `--fit-duration-fast` | 边框、间距与过渡时长      |

组件内部变量 `--_fit-ai-sender-*` 为实现细节，不属于公开 API。

## 无障碍

- 原生 `<textarea>` 承载语义与键盘；`label` prop 经视觉隐藏的 `<label for>` 关联，
  AT 可读、视觉不占位。
- Enter 发送、Shift+Enter 换行；IME 组合期间（compositionstart → compositionend）
  不更新 model、Enter 不发送（组合态 ref + 事件 `isComposing` 双守卫）。
- 发送/停止按钮为原生 `<button type="button">`，`aria-label` 取 AI 语言字典（zh-CN「发送」/
  「停止生成」/ en-US `Send` / `Stop generating`）；空文本时发送按钮禁用；装饰性 SVG `aria-hidden`。
- `error` 输出 `role="alert"` 错误提示，textarea 标注 `aria-invalid="true"` 并经
  `aria-describedby` 关联错误 id。
- 生成态经 `role="status"` 播报（AI 语言字典：zh-CN「正在生成回复」/ en-US `Generating response`）；
  点击停止后播报（zh-CN「已停止生成」/ en-US `Generation stopped`），重新进入生成态清除。
- 聚焦时输入框显示焦点环（`--fit-focus-ring-width` / `--fit-focus-ring-offset`）。

## Vue 3.6 Vapor 使用说明

- 组件为纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 不使用 `h()` / VNode / `getCurrentInstance()`；全局配置经 `hasInjectionContext()`
  守卫的类型安全 Symbol 注入键读取。
- 稳定 id 由模块级计数器生成（禁实例 UID）；boolean props 显式 `default: undefined`
  绕过 Vue Boolean casting，保证上下文回退生效。

## 源码链接

- 组件：`packages/ai/src/sender/sender.vue`
- 类型：`packages/ai/src/sender/types.ts`
- 样式：`packages/ai/src/sender/style/index.css`
- 示例：`packages/ai/src/sender/examples/`
