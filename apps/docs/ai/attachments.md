# FitAiAttachments 附件列表

附件列表用于展示对话中的图片与文件：图片缩略图（带 `alt`，加载失败回退为文件图标）、
文件名与大小格式化（B/KB/MB）、`pending` / `uploading` / `done` / `error` 状态呈现，
以及可选的移除按钮。组件为受控展示组件：点击项 emit `select`、点击移除 emit `remove`，
不内置灯箱/弹层，由应用层处理。

## 安装及导入

```ts
import { FitAiAttachments } from '@geniusmanyxh/fit-ai/attachments'
import type { FitAiAttachment } from '@geniusmanyxh/fit-ai'
```

子路径入口自动加载公共主题与自身样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitAiAttachments } from '@geniusmanyxh/fit-ai'
import '@geniusmanyxh/fit-ai/style'
```

## 基础用法

<DemoFrame demo="ai/attachments/basic" title="图片与文件" />

`items` 接收 `FitAiAttachment[]`（`id` / `name` 必填，`size` / `type` / `url` / `status` 可选）。
`type` 为 `image/*`（或 `type` 缺省/为空串且 URL 扩展名匹配图片）且 `url` 通过安全校验时，
渲染 `<img class="fit-ai-attachments__thumb" :alt="name">`；图片加载失败（`error` 事件）时回退为
文件图标并保留文件名/大小/状态，不破坏布局。文件大小按 B/KB/MB 格式化（KB/MB 四舍五入保留至多
一位小数），非法或负值不展示。`size` 提供 sm/md/lg 三档（可继承全局配置）。

## 状态呈现

<DemoFrame demo="ai/attachments/status" title="pending / uploading / done / error" />

- `pending`：展示状态文本（zh-CN「等待上传」/ en-US `Pending`）。
- `uploading`：列表项 `aria-busy="true"`，预览区显示加载指示 spinner，状态文本经
  `role="status"` 播报（zh-CN「上传中…」/ en-US `Uploading…`）。
- `error`：列表项 `is-error` 错误描边，展示可访问错误文本（zh-CN「上传失败」/
  en-US `Upload failed`），`role="status"` 播报。
- `done`（缺省）：正常态，不展示额外状态文本与 `aria-busy`。

危险 URL（`javascript:` / `data:` / `//host` 等）不会渲染为 `<img>` 或任何可加载资源，
按文件图标展示，`select` 载荷仍保留原始 `url`。

## 可移除

<DemoFrame demo="ai/attachments/removable" title="移除附件" />

`removable` 默认 `false`；开启后每项显示移除按钮，可访问名称包含文件名
（zh-CN「移除 文件名」/ en-US `Remove 文件名`），点击 emit `remove` 整项且不会同时触发
`select`。`disabled` 为 `true` 时主体按钮与移除按钮均原生禁用，不触发 `select` / `remove`。

## Props

| 属性      | 说明                            | 类型                   | 默认值                                                   |
| --------- | ------------------------------- | ---------------------- | -------------------------------------------------------- |
| items     | 附件列表（受控）                | `FitAiAttachment[]`    | 必填                                                     |
| removable | 是否显示移除按钮                | `boolean`              | `false`                                                  |
| disabled  | 禁用交互（选择与移除均不触发）  | `boolean`              | `false`                                                  |
| label     | 可访问名称（根节点 aria-label） | `string`               | —（AI 语言字典：zh-CN `'附件'` / en-US `'Attachments'`） |
| size      | 尺寸档位                        | `'sm' \| 'md' \| 'lg'` | `'md'`（可继承全局配置）                                 |

### FitAiAttachment

| 字段   | 说明                                                        | 类型                                            |
| ------ | ----------------------------------------------------------- | ----------------------------------------------- |
| id     | 唯一标识                                                    | `string`                                        |
| name   | 文件名（可见文本；缩略图存在时由图片 `alt` 提供可访问名称） | `string`                                        |
| size   | 文件大小（字节），按 B/KB/MB 格式化                         | `number`                                        |
| type   | MIME 类型；`image/*` 且 URL 安全时展示缩略图                | `string`                                        |
| url    | 资源地址（仅 http/https 或站内相对路径加载为缩略图）        | `string`                                        |
| status | 上传状态，缺省视为 `done`                                   | `'pending' \| 'uploading' \| 'done' \| 'error'` |

生效值优先级：显式 props > FitConfigProvider（仅 size）> 组件默认。

## Events

| 事件   | 说明                         | 回调参数                  |
| ------ | ---------------------------- | ------------------------- |
| select | 点击附件主体（禁用时不触发） | `(item: FitAiAttachment)` |
| remove | 点击移除按钮（禁用时不触发） | `(item: FitAiAttachment)` |

## Slots

| 插槽  | 说明                                                                  | 作用域参数                                                                                   |
| ----- | --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| item  | 自定义附件主体（替换默认缩略图/名称/大小/状态，列表项与移除按钮保留） | `{ item: FitAiAttachment; index: number; status: FitAiAttachmentStatus; disabled: boolean }` |
| empty | 无附件时的内容（提供时渲染根节点与空态，否则隐藏根节点）              | 无                                                                                           |

## Exposes

无。

## CSS Variables

| 变量                                                                | 用途                                 |
| ------------------------------------------------------------------- | ------------------------------------ |
| `--fit-control-height-sm` / `-md` / `-lg`                           | 三档预览区与移除按钮尺寸             |
| `--fit-icon-size-14` / `-16` / `-20` / `-24`                        | 移除图标、文件图标、spinner 尺寸     |
| `--fit-radius-sm` / `--fit-radius-md` / `--fit-radius-circle`       | 预览区/控件 / 列表项 / spinner 圆角  |
| `--fit-color-bg-surface` / `--fit-color-bg-page`                    | 列表项背景 / 预览区背景              |
| `--fit-color-border` / `--fit-color-primary` / `--fit-color-danger` | 描边 / uploading 强调 / error 错误态 |
| `--fit-color-text-primary` / `--fit-color-text-secondary`           | 名称 / 大小、状态与图标              |
| `--fit-state-hover-bg` / `--fit-state-active-bg`                    | 悬停 / 按下状态层                    |
| `--fit-opacity-disabled`                                            | 禁用透明度                           |
| `--fit-motion-duration-fast` / `--fit-motion-duration-spin`         | 过渡与旋转时长                       |
| `--fit-motion-ease-standard` / `--fit-motion-ease-linear`           | 过渡与旋转缓动                       |
| `--fit-focus-ring-width` / `--fit-focus-ring-offset`                | 焦点环宽度 / 外偏移                  |
| `--fit-border-width` / `--fit-space-*`                              | 边框与间距                           |

组件内部变量 `--_fit-ai-attachments-*` 为实现细节，不属于公开 API。

## 无障碍

- 根节点 `role="group"` + `aria-label`（`label` prop，缺省取 AI 语言字典：zh-CN「附件」/
  en-US `Attachments`）；列表使用 `<ul>` / `<li>` 语义。
- 主体为原生 `<button type="button">`，可访问名称由内容提供（文件名、大小与状态）；移除按钮
  为原生 `<button>`，可访问名称包含文件名（zh-CN「移除 文件名」/ en-US `Remove 文件名`），
  图标 `aria-hidden`。
- 图片 `<img>` 带 `alt`（文件名）；缩略图存在时可见文件名 `<span>` 标记 `aria-hidden` 避免
  重复播报，加载失败后替换为 `aria-hidden` 文件图标并由可见文件名命名。
- `uploading` 列表项标注 `aria-busy="true"` 并显示 `aria-hidden` spinner；状态文本经
  `role="status"` 播报，`error` 错误文本可见且使用 danger 语义色，不只依赖颜色。
- `disabled` 使用原生 `disabled` 属性并阻止事件；聚焦显示焦点环；spinner 与过渡遵守
  `prefers-reduced-motion`。

## Vue 3.6 Vapor 使用说明

- 组件为纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 不使用 `h()` / VNode / `getCurrentInstance()`，无 `v-html` 与 HTML 注入。
- 图片加载失败状态按 `id + url` 键记录，URL 变化后自动重新尝试加载；URL 安全校验仅允许
  `http:` / `https:` 绝对 URL 或站内相对路径，拒绝 `javascript:` / `data:` 等危险协议。

## 源码链接

- 组件：`packages/ai/src/attachments/attachments.vue`
- 类型：`packages/ai/src/attachments/types.ts`
- 工具：`packages/ai/src/attachments/utils.ts`
- 样式：`packages/ai/src/attachments/style/index.css`
- 示例：`packages/ai/src/attachments/examples/`
