# FitUpload 文件上传

文件上传组件负责文件选择、列表展示、操作状态与无障碍交互；实际上传请求由业务经
`upload` 方法注入。支持文件数量与大小限制、类型过滤（`accept`）、拖拽、多选、自定义
上传方法、进度回报、取消（`AbortSignal`）、重试与移除，并与 FitForm / FitFormItem
表单校验集成。卸载后禁止异步回写，取消/移除/重试后的迟到响应会被丢弃。

## 安装及导入

```ts
import { FitUpload } from '@geniusmanyxh/fit-ui/upload'
```

子路径入口自动加载公共主题、自身及依赖组件样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitUpload } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style'
```

## 基础用法

<DemoFrame demo="core/upload/basic" title="基础用法" />

`v-model` 绑定 `FitUploadFile[]`。点击「选择文件」打开系统文件选择器；选择后文件以
`status: 'ready'`、`progress: 0` 加入列表。提供 `upload` 时默认自动上传（`autoUpload`
默认 `true`）：上传中展示进度条与百分比，成功后可点击文件名打开 `url`，失败或取消后
可重试，任意状态均可移除。未提供 `upload` 时文件保持 `ready` 状态，可调用 `submit()`
手动触发。

`upload(file, signal, onProgress)` 接收文件快照、`AbortSignal` 与进度回调（0-100，
越界自动钳制并取整），返回 `Promise<{ url?: string } | void>`。取消、移除、清空或组件
卸载时 `signal` 会被 abort；若上传方法忽略信号并迟到 resolve/reject，组件按任务序号
丢弃该响应，不会覆盖已取消/已移除状态。

## 拖拽、限制与自定义上传

<DemoFrame demo="core/upload/features" title="功能特性" />

- `drag`：启用拖拽上传区域（点击区域同样打开文件选择器）；拖拽进入时高亮，离开或
  放下后复位。根节点始终监听拖拽事件，禁用/只读时阻止默认行为但不接收文件。
- `multiple`：允许一次选择多个文件，默认 `false`；单次仅接受首个文件，其余按 `count`
  拒绝。
- `accept`：原生 accept 语法（如 `image/*,.pdf,application/json`），同时写入原生
  `input[accept]` 并用于选择/拖拽过滤：`.ext` 按文件名后缀匹配，`type/*` 按 MIME
  前缀匹配，`type/subtype` 精确匹配，`*` / `*/*` 接受全部。
- `maxCount`：列表总数上限（0 或不设置不限制）；`maxSize`：单文件最大字节数。
- 校验顺序：类型 → 大小 → 重复（同名同大小，含已有列表与同批文件）→ 数量。被拒绝的
  文件经 `reject` 事件回传 `{ name, size, reason }`，`reason` 为
  `'type' | 'size' | 'count' | 'duplicate'`；全部被拒绝时不发出 `change`。
- `autoUpload`：默认 `true`；设为 `false` 时选择文件后保持 `ready`，调用 `submit()`
  仅上传 `ready` 状态文件。
- 进度经 `onProgress(percent)` 回报，组件更新文件 `progress` 并发出 `progress` 事件
  （不触发 `change` 与表单校验）；状态切换（开始上传/成功/失败/取消/重试/移除）会
  发出 `change` 并回报 FormItem 校验。

## 状态与表单校验

<DemoFrame demo="core/upload/states" title="状态与表单" />

`disabled` 禁用、`readonly` 只读（可查看列表但不可选择、上传、取消、重试或移除）、
`size` 提供 sm/md/lg 三档、`status` 输出 error/success/warning 边框着色。文件条目按
状态输出 `is-ready` / `is-uploading` / `is-success` / `is-error` / `is-cancelled` 类，
并展示对应状态文案（上传中附带百分比）。

置于 FitFormItem 内时，列表或状态变化触发 `change` 校验、焦点离开组件触发 `blur`
校验（`validateEvent=false` 可关闭）；错误状态经上下文传导为 `status="error"`，错误
提示 id 自动并入 `aria-describedby`；Form 的 `disabled` 经上下文传导到上传组件。
**上传中的表单提交**：组件在状态切换时发出 `change` 并重新校验，业务可在自定义规则
中检查 `status === 'uploading'` 拒绝提交（示例见 states），上传完成后错误自动清除；
也可在提交前读取 `modelValue` 判断是否存在上传中文件。`name` 渲染 hidden input，值为
成功文件 URL（无 `url` 时取文件名）以逗号连接。

## 实时 Props 调试

<DemoPanel
  demo="core/upload/basic"
  :controls="[
    { key: 'size', label: '尺寸', type: 'select', default: 'md', options: [
      { label: 'sm', value: 'sm' }, { label: 'md', value: 'md' }, { label: 'lg', value: 'lg' }] },
    { key: 'disabled', label: '禁用', type: 'switch', default: false },
    { key: 'readonly', label: '只读', type: 'switch', default: false },
    { key: 'status', label: '校验状态', type: 'select', default: '', options: [
      { label: '无', value: '' }, { label: 'error', value: 'error' },
      { label: 'success', value: 'success' }, { label: 'warning', value: 'warning' }] },
  ]"
/>

## Props

| 属性          | 说明                                                                              | 类型                                | 默认值                                                |
| ------------- | --------------------------------------------------------------------------------- | ----------------------------------- | ----------------------------------------------------- |
| modelValue    | 文件列表（v-model），默认 `[]`                                                    | `FitUploadFile[]`                   | —                                                     |
| accept        | 接受的文件类型（原生 accept 语法，如 `image/*,.pdf`）；同时用于选择与拖拽过滤     | `string`                            | —                                                     |
| multiple      | 是否允许多选                                                                      | `boolean`                           | `false`                                               |
| maxCount      | 最大文件数量（列表总数上限），0 或不设置表示不限制                                | `number`                            | —                                                     |
| maxSize       | 单文件最大体积（字节），不设置表示不限制                                          | `number`                            | —                                                     |
| drag          | 是否启用拖拽上传区域                                                              | `boolean`                           | `false`                                               |
| upload        | 自定义上传方法：`(file, signal, onProgress) => Promise<{ url?: string } \| void>` | `FitUploadRequest`                  | —                                                     |
| autoUpload    | 选择文件后自动上传（需提供 upload）                                               | `boolean`                           | `true`                                                |
| disabled      | 禁用                                                                              | `boolean`                           | `false`（可继承 FormItem）                            |
| readonly      | 只读：可查看列表但不可选择、上传、取消、重试或移除                                | `boolean`                           | `false`                                               |
| size          | 尺寸档位                                                                          | `'sm' \| 'md' \| 'lg'`              | `'md'`（可继承 FormItem / 全局配置）                  |
| status        | 校验状态（边框着色）                                                              | `'error' \| 'success' \| 'warning'` | —（可继承 FormItem）                                  |
| tip           | 提示文本（触发区下方）                                                            | `string`                            | —                                                     |
| name          | 原生表单字段名（渲染 hidden input，值为成功文件 URL 或文件名以逗号连接）          | `string`                            | —                                                     |
| id            | 触发按钮元素 id；缺省生成稳定 id（禁实例 UID）                                    | `string`                            | —                                                     |
| label         | 可访问名称（根区域 aria-label）                                                   | `string`                            | —（语言字典：zh-CN「文件上传」/ en-US `File upload`） |
| required      | 必填语义（aria-required）                                                         | `boolean`                           | `false`                                               |
| describedBy   | 说明元素 id（aria-describedby，与 FormItem 错误 id 合并）                         | `string`                            | —                                                     |
| validateEvent | 列表/状态变化时回报 FormItem 校验                                                 | `boolean`                           | `true`                                                |

生效值优先级：显式 props > FormItem 上下文 > FitConfigProvider（仅 size）> 组件默认。

## Events

| 事件              | 说明                                           | 回调参数                                |
| ----------------- | ---------------------------------------------- | --------------------------------------- |
| update:modelValue | 文件列表或进度变化时触发（v-model）            | `(files: FitUploadFile[])`              |
| change            | 列表或状态变化（添加/移除/状态切换/取消/重试） | `(files: FitUploadFile[])`              |
| reject            | 文件被类型/大小/数量/重复校验拒绝              | `(rejected: FitUploadRejectedFile[])`   |
| progress          | 上传进度更新（不触发 change 与表单校验）       | `(file: FitUploadFile)`                 |
| success           | 单个文件上传成功                               | `(file: FitUploadFile)`                 |
| error             | 单个文件上传失败                               | `(file: FitUploadFile, error: unknown)` |
| cancel            | 单个文件上传被取消                             | `(file: FitUploadFile)`                 |
| retry             | 单个文件开始重试                               | `(file: FitUploadFile)`                 |
| remove            | 单个文件被移除                                 | `(file: FitUploadFile)`                 |

## Slots

| 插槽    | 说明                                                             |
| ------- | ---------------------------------------------------------------- |
| trigger | 自定义触发按钮/拖拽区内容（替换默认文案与图标）                  |
| file    | 自定义文件条目内容，作用域参数 `{ file, remove, retry, cancel }` |

## Exposes

| 方法        | 说明                                                                |
| ----------- | ------------------------------------------------------------------- |
| submit()    | 上传全部 ready 状态文件（需提供 upload；禁用/只读时忽略）           |
| cancel(id?) | 取消指定 id 的上传中文件；缺省取消全部上传中文件（禁用/只读时忽略） |
| retry(id)   | 重试指定 id 的失败/已取消文件（需提供 upload；禁用/只读时忽略）     |
| remove(id)  | 移除指定 id 的文件（上传中会中止请求；禁用/只读时忽略）             |
| clear()     | 中止全部上传并清空文件列表（禁用/只读时忽略）                       |
| focus()     | 聚焦触发按钮                                                        |

## CSS Variables

| 变量                                                                  | 用途                                      |
| --------------------------------------------------------------------- | ----------------------------------------- |
| `--fit-control-height-sm` / `-md` / `-lg`                             | 三档触发按钮高度                          |
| `--fit-radius-md` / `--fit-radius-sm` / `--fit-radius-pill`           | 触发区/条目圆角、操作按钮、进度条         |
| `--fit-color-bg-surface` / `--fit-color-bg-page`                      | 触发区与条目背景 / 拖拽区与只读背景       |
| `--fit-color-border` / `--fit-color-border-control`                   | 条目边框 / 触发区边框                     |
| `--fit-color-primary` / `-hover` / `-active`                          | 聚焦边框、进度条、链接与悬停态            |
| `--fit-color-success` / `warning` / `danger`                          | status 边框着色与文件状态色               |
| `--fit-color-text-primary` / `--fit-color-text-secondary`             | 正文 / 提示、大小与次要状态文案           |
| `--fit-state-hover-bg` / `--fit-state-active-bg`                      | 操作按钮悬停与激活状态层                  |
| `--fit-text-body-size` / `--fit-text-aux-size`                        | 正文 / 辅助文本字号                       |
| `--fit-text-body-line-height` / `--fit-text-aux-line-height`          | 正文 / 辅助文本行高                       |
| `--fit-font-family` / `--fit-font-weight-medium`                      | 组件字体族 / 文件名与触发文案字重         |
| `--fit-icon-size-14` / `-16` / `-20` / `-24`                          | 操作图标 / 触发图标 / 文件图标 / 拖拽图标 |
| `--fit-focus-ring-width` / `--fit-focus-ring-offset`                  | 焦点环 2px / 外偏移 2px                   |
| `--fit-motion-duration-fast` / `--fit-motion-duration-progress`       | 过渡与进度条动效                          |
| `--fit-motion-ease-standard` / `--fit-border-width` / `--fit-space-*` | 缓动、边框与间距                          |

组件内部变量 `--_fit-upload-*` 为实现细节，不属于公开 API。

## 无障碍

- 根节点 `role="group"` + `aria-label`（`label` 或语言字典：zh-CN「文件上传」/
  en-US `File upload`）；触发按钮为原生 `<button type="button">`，可访问名称取可见
  文案（zh-CN「选择文件」/「将文件拖到此处，或点击选择」；en-US `Choose file` /
  `Drop files here or click to select`），`required`/`status="error"` 分别标注
  `aria-required`/`aria-invalid`，`describedBy` 与 FormItem 错误 id 合并输出
  `aria-describedby`。
- 原生文件输入 `type="file"` 以 `display: none` 隐藏并标注 `aria-hidden="true"`、
  `tabindex="-1"`，不进入 Tab 序列与无障碍树；点击触发按钮经 `input.click()` 打开。
- 文件列表为 `<ul>` / `<li>`；上传中进度条 `role="progressbar"` + `aria-valuemin` /
  `aria-valuemax` / `aria-valuenow`，可访问名称取语言字典（zh-CN「上传进度：文件名」/
  en-US `Upload progress: filename`）；状态文案可见（待上传/上传中 N%/上传成功/上传
  失败/已取消）。
- 取消、重试、移除按钮为图标按钮，可访问名称取语言字典（zh-CN「取消上传 文件名」/
  「重试上传 文件名」/「移除 文件名」；en-US `Cancel upload filename` /
  `Retry upload filename` / `Remove filename`），并带 `title` 提示。
- 成功且带 `url` 的文件名渲染为 `<a target="_blank" rel="noopener noreferrer">`。
- `prefers-reduced-motion: reduce` 时禁用触发区、条目、进度条与操作按钮过渡动效。

## Vue 3.6 Vapor 使用说明

- 组件为纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 不使用 `h()` / VNode / `getCurrentInstance()`；表单/全局上下文经
  `hasInjectionContext()` 守卫的类型安全 Symbol 注入键传递。
- 稳定 id 由模块级计数器生成（禁实例 UID）；`defineModel` 配合本地 `currentFiles`
  与 `watch(..., { flush: 'sync' })` 规避 Vapor 同步读回旧值陷阱。
- 上传任务以 `Map<id, { controller, seq }>` 跟踪：取消/移除/清空/卸载时 abort 并删除
  任务，重试时重新创建任务；迟到响应按任务序号与 `signal.aborted` 丢弃；`onUnmounted`
  中止全部任务。
- boolean props 显式 `default: undefined` 绕过 Vue Boolean casting，保证上下文回退生效。

## 源码链接

- 组件：`packages/ui/src/upload/upload.vue`
- 类型：`packages/ui/src/upload/types.ts`
- 样式：`packages/ui/src/upload/style/index.css`
- 示例：`packages/ui/src/upload/examples/`
