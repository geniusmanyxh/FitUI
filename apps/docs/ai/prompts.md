# FitAiPrompts 快捷提示词

快捷提示词用于在对话入口展示可点选的预设指令。FitAiPrompts 受控消费 `items`（扁平）
或 `groups`（分组，优先），点击条目 emit `select` 整项数据（含 `content`），
由业务决定回填输入框或直接发送；`disabled` 项不可触发但保持 AT 可感知。

## 安装及导入

```ts
import { FitAiPrompts } from '@geniusmanyxh/fit-ai/prompts'
```

子路径入口自动加载公共主题、自身及依赖组件样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitAiPrompts } from '@geniusmanyxh/fit-ai'
import '@geniusmanyxh/fit-ai/style'
```

## 基础用法

<DemoFrame demo="ai/prompts/basic" title="基础用法" />

`items` 接收 `FitAiPrompt[]`（`id` / `label` / `content` 必填，`description` / `disabled` 可选）；
`select` 事件携带被点击的整项。`size` 提供 sm/md/lg 三档。

## 分组展示

<DemoFrame demo="ai/prompts/groups" title="分组提示词" />

`groups` 接收 `FitAiPromptGroup[]`（`id` / `label` / `items`），提供时优先于 `items`；
每组渲染标题（h3）并经 `aria-labelledby` 关联组内列表。

## 实时 Props 调试

<DemoPanel
  demo="ai/prompts/basic"
  :controls="[
    { key: 'size', label: '尺寸', type: 'select', default: 'md', options: [
      { label: 'sm', value: 'sm' }, { label: 'md', value: 'md' }, { label: 'lg', value: 'lg' }] },
  ]"
/>

## Props

| 属性   | 说明                            | 类型                   | 默认值                                                 |
| ------ | ------------------------------- | ---------------------- | ------------------------------------------------------ |
| items  | 提示词列表（扁平默认形态）      | `FitAiPrompt[]`        | `[]`                                                   |
| groups | 分组展示：提供时优先于 items    | `FitAiPromptGroup[]`   | —                                                      |
| label  | 可访问名称（根节点 aria-label） | `string`               | —（AI 语言字典：zh-CN `'提示词'` / en-US `'Prompts'`） |
| size   | 尺寸档位                        | `'sm' \| 'md' \| 'lg'` | `'md'`（可继承全局配置）                               |

生效值优先级：显式 props > FitConfigProvider（仅 size）> 组件默认。

### FitAiPrompt

| 字段        | 说明             | 类型      |
| ----------- | ---------------- | --------- |
| id          | 唯一标识         | `string`  |
| label       | 展示标题         | `string`  |
| content     | 提示词正文       | `string`  |
| description | 辅助说明（可选） | `string`  |
| disabled    | 禁用（可选）     | `boolean` |

### FitAiPromptGroup

| 字段  | 说明       | 类型            |
| ----- | ---------- | --------------- |
| id    | 分组标识   | `string`        |
| label | 分组标题   | `string`        |
| items | 组内提示词 | `FitAiPrompt[]` |

## Events

| 事件   | 说明                         | 回调参数              |
| ------ | ---------------------------- | --------------------- |
| select | 点击非禁用条目，携带整项数据 | `(item: FitAiPrompt)` |

## Slots

无。

## Exposes

无。

## CSS Variables

| 变量                                                           | 用途                    |
| -------------------------------------------------------------- | ----------------------- |
| `--fit-control-height-sm` / `-md` / `-lg`                      | 三档条目最小高度        |
| `--fit-radius-md`                                              | 条目圆角                |
| `--fit-color-bg-surface` / `--fit-color-border-control`        | 条目背景 / 边框         |
| `--fit-color-primary` / `-hover` / `-active`                   | 悬停/按下边框与混色背景 |
| `--fit-color-text-primary` / `--fit-color-text-secondary`      | 标题正文 / 说明与组标题 |
| `--fit-font-size-body` / `--fit-font-size-aux`                 | 条目 / 说明与组标题字号 |
| `--fit-focus-ring-width` / `--fit-focus-ring-offset`           | 焦点环宽度 / 外偏移     |
| `--fit-border-width` / `--fit-space-*` / `--fit-duration-fast` | 边框、间距与过渡时长    |

组件内部变量 `--_fit-ai-prompts-*` 为实现细节，不属于公开 API。

## 无障碍

- 根节点 `role="group"` + `aria-label`（`label` prop，缺省取 AI 语言字典：zh-CN「提示词」/
  en-US `Prompts`）标注提示词区域。
- 条目为原生 `<button type="button">`，天然进入 Tab 序列并支持 Enter/Space 触发。
- 分组标题为 `<h3>`，经 id 与组内 `<ul>` 的 `aria-labelledby` 关联；
  扁平形态列表以 `label` 作为 `aria-label`。
- `disabled` 项标注 `aria-disabled="true"`（保持 AT 可感知），点击被守卫不触发 `select`。
- 聚焦时条目显示焦点环（`--fit-focus-ring-width` / `--fit-focus-ring-offset`）。

## Vue 3.6 Vapor 使用说明

- 组件为纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 不使用 `h()` / VNode / `getCurrentInstance()`；全局配置经 `hasInjectionContext()`
  守卫的类型安全 Symbol 注入键读取。
- 稳定 id 由模块级计数器生成（禁实例 UID）；共享数据模型 `FitAiPrompt` 定义于
  `packages/ai/src/types.ts`，公开类型禁引用内部包。

## 源码链接

- 组件：`packages/ai/src/prompts/prompts.vue`
- 类型：`packages/ai/src/prompts/types.ts`（共享模型 `packages/ai/src/types.ts`）
- 样式：`packages/ai/src/prompts/style/index.css`
- 示例：`packages/ai/src/prompts/examples/`
