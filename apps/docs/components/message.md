# FitMessage 消息

消息用于操作后的轻量级即时反馈。FitMessage 系统由三部分组成：
模块级响应式队列（`message/queue.ts`）、`useMessage()` API 与显式挂载的
`FitMessageHost` 宿主（Teleport 到 body、顶部居中堆叠）。支持四语义类型、
自动关闭、常驻、grouping 合并计数与句柄关闭；明暗主题经 Provider 自动继承。

## 宿主显式挂载（必读）

**2.0 不再隐式创建应用**（旧版 `createApp` + 动态 mount 已移除，ADR-005 第 3 节）。
消息要显示出来，必须在应用内**显式挂载一次 `FitMessageHost`**，且置于
`FitConfigProvider` 子树内以继承主题 / 品牌色（宿主 Teleport 脱离 Provider DOM，
经 `teleportProps` 显式绑定主题属性）：

```vue
<script setup lang="ts" vapor>
import { FitConfigProvider } from '@geniusmanyxh/fit-ui/config-provider'
import { FitMessageHost, useMessage } from '@geniusmanyxh/fit-ui/message'

const { message } = useMessage()
</script>

<template>
  <FitConfigProvider>
    <!-- 应用其余部分 -->
    <FitMessageHost />
  </FitConfigProvider>
</template>
```

未挂载宿主时 `useMessage()` 仍可入队（纯数据），但不会渲染任何内容。
计时器归宿主生命周期：宿主卸载即清理全部计时器，队列数据不受影响。

## 破坏性变更（1.x → 2.0）

| 旧版行为 / API                       | 2.0 替代                                         |
| ------------------------------------ | ------------------------------------------------ |
| `createApp` 隐式建应用动态挂载       | 显式挂载 `FitMessageHost`（见上节）              |
| `dangerouslyUseHTMLString` HTML 渲染 | 移除；`content` 纯文本，富文本走默认插槽         |
| `duration: 'notime'`                 | `duration: 0`（不自动关闭，默认显示关闭按钮）    |
| `type: 'warn'` / `'error'`           | `'warning'` / `'danger'`                         |
| `type` 缺省 `'default'`              | 缺省 `'info'`                                    |
| `msg` 字段                           | `content`                                        |
| `appendTo` 自定义挂载点              | 移除；固定 Teleport 到 `body`                    |
| DOM class 判重去重                   | `grouping: true` 队列按 type+content 合并计数    |
| `zIndex` / `offset` 自定义           | 移除；z-index 由 overlay `nextZIndex()` 统一分配 |
| `icon` 字符串图标名 / `onShow`       | 移除；图标按类型内置，无显示回调                 |

## 安装及导入

```ts
import { FitMessage, FitMessageHost, useMessage } from '@geniusmanyxh/fit-ui/message'
```

子路径入口自动加载公共主题、自身及依赖组件样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitMessage, FitMessageHost, useMessage } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style'
```

## 基础用法

<DemoFrame demo="core/message/basic" title="四语义类型与 closeAll" />

```vue
<script setup lang="ts" vapor>
import { FitButton } from '@geniusmanyxh/fit-ui/button'
import { FitConfigProvider } from '@geniusmanyxh/fit-ui/config-provider'
import { FitMessageHost, useMessage } from '@geniusmanyxh/fit-ui/message'

const { message, success, warning, info, danger, closeAll } = useMessage()
</script>

<template>
  <FitConfigProvider>
    <FitButton @click="message('这是一条普通消息')">打开消息</FitButton>
    <FitButton @click="success('操作成功')">成功</FitButton>
    <FitButton @click="closeAll()">全部关闭</FitButton>
    <FitMessageHost />
  </FitConfigProvider>
</template>
```

## 时长 / 合并计数 / 句柄

<DemoFrame demo="core/message/options" title="常驻 / grouping / 短驻 / 句柄关闭" />

- `duration: 0` 常驻不自动关闭（默认带关闭按钮，可用 `showClose: false` 覆盖）；
- `grouping: true` 同 type+content 合并计数递增并**重启计时器**；
- 入队返回 `{ close() }` 句柄，幂等关闭该条消息；
- `onClose` 在自动关闭 / 手动关闭 / closeAll 时均触发，每条恰好一次。

## useMessage() API

| 方法     | 说明                                 | 返回               |
| -------- | ------------------------------------ | ------------------ |
| message  | 入队（字符串简写等价 `{ content }`） | `FitMessageHandle` |
| success  | 入队并强制 `type: 'success'`         | `FitMessageHandle` |
| warning  | 入队并强制 `type: 'warning'`         | `FitMessageHandle` |
| info     | 入队并强制 `type: 'info'`            | `FitMessageHandle` |
| danger   | 入队并强制 `type: 'danger'`          | `FitMessageHandle` |
| closeAll | 清空队列，逐条触发 onClose           | —                  |

### 入队选项（FitMessageOptions）

| 选项      | 说明                           | 类型                                           | 默认值           |
| --------- | ------------------------------ | ---------------------------------------------- | ---------------- |
| content   | 消息文本（必填）               | `string`                                       | —                |
| type      | 语义类型                       | `'success' \| 'warning' \| 'danger' \| 'info'` | `'info'`         |
| duration  | 自动关闭毫秒数；0 = 不自动关闭 | `number`                                       | `3000`           |
| showClose | 显示关闭按钮                   | `boolean`                                      | `duration === 0` |
| grouping  | 同 type+content 合并计数       | `boolean`                                      | `false`          |
| onClose   | 关闭回调（恰好一次）           | `() => void`                                   | —                |

### 队列纯数据 API（高级用法）

`messageQueue`（响应式数组）、`enqueueMessage(params)`、`closeMessage(id)`、
`closeAllMessages()` 经组件子路径导出，供自定义宿主 / 测试直接操作队列：

```ts
import {
  messageQueue,
  enqueueMessage,
  closeMessage,
  closeAllMessages,
} from '@geniusmanyxh/fit-ui/message'
```

## FitMessage Props（单条展示）

| 属性      | 说明                         | 类型                                           | 默认值   |
| --------- | ---------------------------- | ---------------------------------------------- | -------- |
| type      | 语义类型                     | `'success' \| 'warning' \| 'danger' \| 'info'` | `'info'` |
| content   | 消息文本（可被默认插槽覆盖） | `string`                                       | —        |
| showClose | 显示关闭按钮                 | `boolean`                                      | `false`  |
| count     | grouping 计数徽标（>1 渲染） | `number`                                       | `1`      |

## Events

| 事件  | 说明         | 回调参数 |
| ----- | ------------ | -------- |
| close | 点击关闭按钮 | —        |

## Slots

| 插槽    | 说明                                |
| ------- | ----------------------------------- |
| default | 覆盖消息内容（覆盖 `content` 属性） |

## Exposes

无。

## CSS Variables

| 变量                                                                                      | 用途                                |
| ----------------------------------------------------------------------------------------- | ----------------------------------- |
| `--fit-color-success` / `--fit-color-warning` / `--fit-color-danger` / `--fit-color-info` | 四态状态色（图标 / 计数徽标派生源） |
| `--fit-color-bg-elevated`                                                                 | 消息底色与计数徽标前景              |
| `--fit-color-border` / `--fit-border-width`                                               | 边框                                |
| `--fit-color-text-primary` / `--fit-color-text-secondary`                                 | 文字色 / 阴影与图标前景收敛基色     |
| `--fit-space-4` / `--fit-space-8` / `--fit-space-12` / `--fit-space-20`                   | 内边距 / 堆叠间距 / 宿主顶部偏移    |
| `--fit-radius-md`                                                                         | 圆角                                |
| `--fit-icon-size-14` / `--fit-icon-size-16`                                               | 关闭按钮 / 状态图标尺寸             |
| `--fit-font-size-aux` / `--fit-line-height-aux`                                           | 计数徽标排版                        |
| `--fit-duration-overlay` / `--fit-duration-fast`                                          | 入场动画 / 关闭按钮过渡             |

## 无障碍

- 单条消息根节点 `role="alert"`，插入即被读屏播报。
- 关闭按钮 `aria-label` 取语言字典（zh-CN「关闭消息」/ en-US `Close message`）与 `:focus-visible` 焦点环。
- 计数徽标为状态色底 + elevated 前景，明暗两套对比度均 ≥5:1。
- 入场动画尊重 `prefers-reduced-motion: reduce`（直接禁用动画）。

## Vue 3.6 Vapor 使用说明

- 纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 队列为模块级 `reactive` 纯数据（无 DOM 引用、无 `createApp`/`h`/动态 mount）；
  宿主经 `watch(queue, …, { deep, flush: 'sync' })` 管理计时器，`onScopeDispose` 全量清理。
- z-index 经 overlay `nextZIndex()` 统一分配（首次 2001），禁硬编码。

## 源码链接

- 单条组件：`packages/ui/src/message/message.vue`
- 宿主：`packages/ui/src/message/message-host.vue`
- 队列：`packages/ui/src/message/queue.ts`
- API：`packages/ui/src/message/use-message.ts`
- 类型：`packages/ui/src/message/types.ts`
- 样式：`packages/ui/src/message/style/index.css`
- 示例：`packages/ui/src/message/examples/`
