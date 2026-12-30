# FitAiConversations 历史会话列表

历史会话列表用于 AI 工作台的侧边栏：按分组展示历史会话、受控切换当前会话、行内重命名。
组件为受控展示组件：`items` 与 `modelValue` 由业务维护，不内置持久化、后端请求或会话新建/删除；
新建与删除等操作由应用通过 `header` / `footer` / `item` 插槽或外部操作区提供。

## 安装及导入

```ts
import { FitAiConversations } from '@geniusmanyxh/fit-ai/conversations'
import type { FitAiConversation } from '@geniusmanyxh/fit-ai'
```

子路径入口自动加载公共主题与自身样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitAiConversations } from '@geniusmanyxh/fit-ai'
import '@geniusmanyxh/fit-ai/style'
```

## 基础用法

<DemoFrame demo="ai/conversations/basic" title="基础用法" />

`items` 接收 `FitAiConversation[]`（`id` / `title` 必填，`group` / `updatedAt` / `pinned` 可选）。
`v-model` 绑定当前选中会话 `id`（受控，支持 `modelValue` 为 `null` 表示未选中）；点击会话同时
emit `update:modelValue` 与 `select`（载荷为整项 `FitAiConversation`）。当前项带
`aria-current="true"` 与 `is-active` 样式；`disabled` 禁用全部交互（切换、重命名、分组折叠）。
长标题单行省略截断，主按钮 `title` 属性保留完整标题。

## 分组与折叠

<DemoFrame demo="ai/conversations/groups" title="分组、置顶与折叠" />

- 分组按 `group` 字符串首次出现的顺序渲染；未分组项（含 `group` 缺省或纯空白）合并渲染在
  最前，且不渲染分组标题与折叠按钮。
- 同组内置顶项（`pinned: true`）稳定排在前面，并显示置顶图标与读屏文本（`aria-hidden` 图标 +
  视觉隐藏文案）；`updatedAt` 不默认渲染，经 `item` 插槽暴露供业务格式化展示。
- 命名分组标题为原生按钮，带 `aria-expanded`；点击折叠/展开该分组并 emit
  `group-toggle`（载荷 `{ group: string; collapsed: boolean }`）。折叠状态由组件内部维护
  （不提供受控折叠 prop）。

## 行内重命名

<DemoFrame demo="ai/conversations/rename" title="行内重命名与底部插槽" />

`renameable` 默认 `false`；开启后每项显示重命名图标按钮（可访问名称取语言字典
`rename(title)`，如「重命名 产品规划讨论」）。点击进入行内输入框（自动聚焦并全选，输入框
`aria-label` 同样包含会话标题）：

- **Enter 提交**：标题去除首尾空白后非空则 emit `rename { id, title }` 并退出编辑；
  空/纯空白标题不提交并保持编辑态。
- **Esc 取消**：不 emit，退出编辑并把焦点还给该会话主按钮。
- **失焦取消**：输入框失焦不提交、不 emit（焦点不移回主按钮，避免抢占用户下一步点击目标）；
  提交或取消后主按钮恢复并把焦点还给主按钮（失焦场景除外）。
- **禁用**：`disabled` 为 `true` 时不可进入重命名；编辑中切换为禁用会取消编辑。
- `rename` 事件仅上报意图，业务需自行更新 `items` 中的标题。

## Props

| 属性       | 说明                                   | 类型                  | 默认值                                                                |
| ---------- | -------------------------------------- | --------------------- | --------------------------------------------------------------------- |
| items      | 会话列表（受控）                       | `FitAiConversation[]` | 必填                                                                  |
| modelValue | 当前选中会话 id（受控，支持 v-model）  | `string \| null`      | `null`                                                                |
| label      | 根节点无障碍名称（`<nav aria-label>`） | `string`              | —（AI 语言字典：zh-CN `'历史会话'` / en-US `'Conversation history'`） |
| renameable | 是否允许行内重命名（显示重命名按钮）   | `boolean`             | `false`                                                               |
| disabled   | 禁用全部交互（切换、重命名、分组折叠） | `boolean`             | `false`                                                               |

### FitAiConversation

| 字段      | 说明                                                         | 类型      |
| --------- | ------------------------------------------------------------ | --------- |
| id        | 唯一标识                                                     | `string`  |
| title     | 会话标题（单行省略，主按钮 `title` 属性保留完整文本）        | `string`  |
| group     | 分组名称（可选；纯空白视为未分组）                           | `string`  |
| updatedAt | 最近更新时间戳（毫秒，可选；默认不渲染，经 `item` 插槽暴露） | `number`  |
| pinned    | 是否置顶（可选；组内置前并显示置顶标记）                     | `boolean` |

## Events

| 事件              | 说明                                  | 回调参数                                           |
| ----------------- | ------------------------------------- | -------------------------------------------------- |
| update:modelValue | 切换会话（v-model 回流）              | `(value: string)`                                  |
| select            | 点击会话（禁用时不触发）              | `(conversation: FitAiConversation)`                |
| rename            | 提交非空标题（trim 后；空标题不提交） | `(payload: { id: string; title: string })`         |
| group-toggle      | 折叠 / 展开命名分组                   | `(payload: { group: string; collapsed: boolean })` |

## Slots

| 插槽   | 说明                                                  | 作用域参数                                                                                                                                                             |
| ------ | ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| header | 顶部操作区（如标题、新建按钮）                        | `{ count: number; disabled: boolean }`                                                                                                                                 |
| item   | 自定义会话行内容（替换默认主按钮/输入框与重命名按钮） | `{ conversation: FitAiConversation; active: boolean; renaming: boolean; disabled: boolean; draft: string; select; startRename; setDraft; submitRename; cancelRename }` |
| empty  | 空列表内容（缺省渲染语言字典空态文案）                | 无                                                                                                                                                                     |
| footer | 底部操作区（如新建会话按钮；空列表时仍渲染）          | `{ count: number; disabled: boolean }`                                                                                                                                 |

`item` 插槽接管整行渲染（含重命名交互）：`select(conversation)` 触发切换，
`startRename(conversation)` 进入编辑并把 `draft` 初始化为当前标题，`setDraft(value)` 更新草稿，
`submitRename(conversation)` / `cancelRename(conversation, restoreFocus?)` 提交或取消编辑。

## Exposes

无。

## CSS Variables

| 变量                                                            | 用途                                       |
| --------------------------------------------------------------- | ------------------------------------------ |
| `--fit-color-bg-surface` / `--fit-color-bg-page`                | 根容器背景 / 输入框背景                    |
| `--fit-color-border` / `--fit-color-border-control`             | 根容器描边 / 重命名输入框描边              |
| `--fit-color-text-primary` / `--fit-color-text-secondary`       | 会话标题、分组标题 / 辅助文本与图标        |
| `--fit-color-primary` / `-hover` / `-active`                    | 选中态、焦点环、悬停/按下混色              |
| `--fit-state-hover-bg` / `--fit-state-active-bg`                | 悬停 / 按下状态层                          |
| `--fit-control-height-sm` / `-md`                               | 分组按钮与重命名按钮 / 会话行与输入框高度  |
| `--fit-icon-size-14`                                            | 置顶、折叠与重命名图标尺寸                 |
| `--fit-radius-sm` / `--fit-radius-md` / `--fit-radius-card`     | 分组按钮与重命名按钮 / 会话行 / 根容器圆角 |
| `--fit-text-body-*` / `--fit-text-aux-*` / `--fit-text-title-*` | 会话 / 辅助与分组 / 标题排版               |
| `--fit-font-weight-medium` / `--fit-font-weight-semibold`       | 分组标题与选中项 / 外部标题示例字重        |
| `--fit-motion-duration-fast` / `--fit-motion-ease-standard`     | 过渡时长与缓动                             |
| `--fit-focus-ring-width` / `--fit-focus-ring-offset`            | 焦点环宽度 / 外偏移                        |
| `--fit-border-width` / `--fit-space-*`                          | 边框与间距                                 |
| `--fit-opacity-disabled`                                        | 禁用透明度                                 |

组件内部变量 `--_fit-ai-conversations-*` 为实现细节，不属于公开 API。

## 无障碍

- 根节点为 `<nav>` 并带 `aria-label`（`label` prop，缺省取 AI 语言字典：zh-CN「历史会话」/
  en-US `Conversation history`）；分组内会话为 `<ul>` / `<li>` 语义。
- 会话主按钮为原生 `<button type="button">`，天然进入 Tab 序列并支持 Enter/Space；
  当前项带 `aria-current="true"`；置顶图标 `aria-hidden="true"`，置顶状态由视觉隐藏文本
  （zh-CN「已置顶」/ en-US `Pinned`）供读屏感知。
- 分组标题为原生按钮并带 `aria-expanded`；重命名按钮与输入框的可访问名称包含会话标题
  （zh-CN「重命名 标题」/ en-US `Rename 标题`）。
- 重命名支持 Enter 提交、Esc 取消；Esc 与提交后焦点回到会话主按钮；空标题不提交。
- `disabled` 使用原生 `disabled` 属性并阻断处理器；聚焦显示焦点环；动效遵守
  `prefers-reduced-motion`。

## Vue 3.6 Vapor 使用说明

- 组件为纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 不使用 `h()` / VNode / `getCurrentInstance()` / `v-html`；`modelValue` 受控，经
  `update:modelValue` 回流（不使用 `defineModel()`）。
- 分组、置顶排序与折叠状态由 `computed` 派生；无计时器、无全局监听，无卸载清理负担。

## 源码链接

- 组件：`packages/ai/src/conversations/conversations.vue`
- 类型：`packages/ai/src/conversations/types.ts`
- 样式：`packages/ai/src/conversations/style/index.css`
- 示例：`packages/ai/src/conversations/examples/`
