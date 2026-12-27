# FitNotification 通知

通知用于带标题的较重要系统级反馈。FitNotification 系统由三部分组成：
模块级响应式队列（`notification/queue.ts`）、`useNotification()` API 与显式挂载的
`FitNotificationHost` 宿主（Teleport 到 body，四象限独立堆叠）。支持 title / content、
四语义类型、自动关闭、常驻、grouping 合并计数、onClick 与句柄关闭；
明暗主题经 Provider 自动继承。

## 宿主显式挂载（必读）

**2.0 不再隐式创建应用**（旧版 `createApp` + 动态 mount 已移除，ADR-005 第 3 节）。
通知要显示出来，必须在应用内**显式挂载一次 `FitNotificationHost`**，且置于
`FitConfigProvider` 子树内以继承主题 / 品牌色（宿主 Teleport 脱离 Provider DOM，
经 `teleportProps` 显式绑定主题属性）：

```vue
<script setup lang="ts" vapor>
import { FitConfigProvider } from '@geniusmanyxh/fit-ui/config-provider'
import { FitNotificationHost, useNotification } from '@geniusmanyxh/fit-ui/notification'

const { notification } = useNotification()
</script>

<template>
  <FitConfigProvider>
    <!-- 应用其余部分 -->
    <FitNotificationHost />
  </FitConfigProvider>
</template>
```

未挂载宿主时 `useNotification()` 仍可入队（纯数据），但不会渲染任何内容。
计时器归宿主生命周期：宿主卸载即清理全部计时器，队列数据不受影响。

## 破坏性变更（1.x → 2.0）

| 旧版行为 / API                       | 2.0 替代                                             |
| ------------------------------------ | ---------------------------------------------------- |
| `createApp` 隐式建应用动态挂载       | 显式挂载 `FitNotificationHost`（见上节）             |
| `dangerouslyUseHTMLString` HTML 渲染 | 移除；`content` 纯文本，富文本走默认插槽             |
| `duration: 'notime'`                 | `duration: 0`（不自动关闭）                          |
| `type: 'error'`（及 `'warn'`）       | `'danger'`（及 `'warning'`）                         |
| `message` 字段                       | `content`                                            |
| `visible` 受控字段                   | 移除；显示由队列驱动，句柄 `close()` 关闭            |
| `appendTo` 自定义挂载点              | 移除；固定 Teleport 到 `body`                        |
| DOM class 判重去重                   | `grouping: true` 按 type+content+title+position 合并 |
| `zIndex` / `offset` 自定义           | 移除；z-index 由 overlay `nextZIndex()` 统一分配     |
| `icon` 字符串图标名 / `onShow`       | 移除；图标按类型内置，无显示回调                     |

## 安装及导入

```ts
import {
  FitNotification,
  FitNotificationHost,
  useNotification,
} from '@geniusmanyxh/fit-ui/notification'
```

子路径入口自动加载公共主题、自身及依赖组件样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitNotification, FitNotificationHost, useNotification } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style'
```

## 基础用法

<DemoFrame demo="core/notification/basic" title="标题正文 / onClick / closeAll" />

```vue
<script setup lang="ts" vapor>
import { FitButton } from '@geniusmanyxh/fit-ui/button'
import { FitConfigProvider } from '@geniusmanyxh/fit-ui/config-provider'
import { FitNotificationHost, useNotification } from '@geniusmanyxh/fit-ui/notification'

const { notification, success, closeAll } = useNotification()
</script>

<template>
  <FitConfigProvider>
    <FitButton @click="notification({ title: '通知标题', content: '通知正文' })">
      打开通知
    </FitButton>
    <FitButton @click="closeAll()">全部关闭</FitButton>
    <FitNotificationHost />
  </FitConfigProvider>
</template>
```

## 四象限堆叠

<DemoFrame demo="core/notification/position" title="top-right / top-left / bottom-right / bottom-left" />

`position` 指定堆叠象限（默认 `top-right`），各象限独立堆叠互不影响；
底部象限反向堆叠（新条目贴近角落）。`onClick` 点击条目触发，
点击关闭按钮不触发 `onClick`（只触发 `onClose` 并移除）。

## useNotification() API

| 方法         | 说明                                 | 返回                    |
| ------------ | ------------------------------------ | ----------------------- |
| notification | 入队（字符串简写等价 `{ content }`） | `FitNotificationHandle` |
| success      | 入队并强制 `type: 'success'`         | `FitNotificationHandle` |
| warning      | 入队并强制 `type: 'warning'`         | `FitNotificationHandle` |
| info         | 入队并强制 `type: 'info'`            | `FitNotificationHandle` |
| danger       | 入队并强制 `type: 'danger'`          | `FitNotificationHandle` |
| closeAll     | 清空四象限队列，逐条触发 onClose     | —                       |

### 入队选项（FitNotificationOptions）

| 选项      | 说明                                    | 类型                                                           | 默认值        |
| --------- | --------------------------------------- | -------------------------------------------------------------- | ------------- |
| content   | 通知正文（必填）                        | `string`                                                       | —             |
| title     | 标题（无标题不渲染标题区）              | `string`                                                       | —             |
| type      | 语义类型                                | `'success' \| 'warning' \| 'danger' \| 'info'`                 | `'info'`      |
| duration  | 自动关闭毫秒数；0 = 不自动关闭          | `number`                                                       | `4500`        |
| showClose | 显示关闭按钮                            | `boolean`                                                      | `true`        |
| grouping  | 同 type+content+title+position 合并计数 | `boolean`                                                      | `false`       |
| position  | 堆叠象限                                | `'top-right' \| 'top-left' \| 'bottom-right' \| 'bottom-left'` | `'top-right'` |
| onClick   | 点击条目回调（关闭按钮不触发）          | `() => void`                                                   | —             |
| onClose   | 关闭回调（恰好一次）                    | `() => void`                                                   | —             |

### 队列纯数据 API（高级用法）

`notificationQueue`（响应式数组）、`enqueueNotification(params)`、
`closeNotification(id)`、`closeAllNotifications()` 经组件子路径导出，
供自定义宿主 / 测试直接操作队列：

```ts
import {
  notificationQueue,
  enqueueNotification,
  closeNotification,
  closeAllNotifications,
} from '@geniusmanyxh/fit-ui/notification'
```

## FitNotification Props（单条展示）

| 属性      | 说明                         | 类型                                           | 默认值   |
| --------- | ---------------------------- | ---------------------------------------------- | -------- |
| type      | 语义类型                     | `'success' \| 'warning' \| 'danger' \| 'info'` | `'info'` |
| title     | 标题（可选）                 | `string`                                       | —        |
| content   | 通知正文（可被默认插槽覆盖） | `string`                                       | —        |
| showClose | 显示关闭按钮                 | `boolean`                                      | `true`   |
| count     | grouping 计数徽标（>1 渲染） | `number`                                       | `1`      |

## Events

| 事件  | 说明         | 回调参数 |
| ----- | ------------ | -------- |
| close | 点击关闭按钮 | —        |

条目整体点击经单根 attrs 透传（宿主绑定 `onClick`），不声明 click emit。

## Slots

| 插槽    | 说明                                |
| ------- | ----------------------------------- |
| default | 覆盖通知正文（覆盖 `content` 属性） |

## Exposes

无。

## CSS Variables

| 变量                                                                                      | 用途                                |
| ----------------------------------------------------------------------------------------- | ----------------------------------- |
| `--fit-color-success` / `--fit-color-warning` / `--fit-color-danger` / `--fit-color-info` | 四态状态色（图标 / 计数徽标派生源） |
| `--fit-color-bg-elevated`                                                                 | 通知底色与计数徽标前景              |
| `--fit-color-text-primary` / `--fit-color-text-secondary`                                 | 标题 / 正文文字色与阴影收敛基色     |
| `--fit-space-4` / `--fit-space-12` / `--fit-space-16` / `--fit-space-20`                  | 间距 / 内边距 / 象限偏移            |
| `--fit-radius-card`                                                                       | 卡片圆角                            |
| `--fit-icon-size-14` / `--fit-icon-size-20`                                               | 关闭按钮 / 状态图标尺寸             |
| `--fit-font-size-aux` / `--fit-line-height-aux`                                           | 计数徽标排版                        |
| `--fit-duration-overlay` / `--fit-duration-fast`                                          | 入场动画 / 关闭按钮过渡             |

组件内部变量 `--_fit-notification-width`（默认 336px）可在作用域内覆盖通知宽度。

## 无障碍

- 四象限容器**恒渲染**并带 `aria-live="polite"`（persistent live region）：
  live region 先于内容存在，读屏才能可靠播报插入的通知。
- 关闭按钮 `aria-label` 取语言字典（zh-CN「关闭通知」/ en-US `Close notification`）与
  `:focus-visible` 焦点环；状态图标为装饰性 SVG（`aria-hidden="true"`）。
- 计数徽标为状态色底 + elevated 前景，明暗两套对比度均 ≥5:1。
- 入场动画尊重 `prefers-reduced-motion: reduce`（直接禁用动画）。

## Vue 3.6 Vapor 使用说明

- 纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 队列为模块级 `reactive` 纯数据（无 DOM 引用、无 `createApp`/`h`/动态 mount）；
  宿主经 `watch(queue, …, { deep, flush: 'sync' })` 管理计时器，`onScopeDispose` 全量清理。
- z-index 经 overlay `nextZIndex()` 统一分配（首次 2001），禁硬编码。

## 源码链接

- 单条组件：`packages/ui/src/notification/notification.vue`
- 宿主：`packages/ui/src/notification/notification-host.vue`
- 队列：`packages/ui/src/notification/queue.ts`
- API：`packages/ui/src/notification/use-notification.ts`
- 类型：`packages/ui/src/notification/types.ts`
- 样式：`packages/ui/src/notification/style/index.css`
- 示例：`packages/ui/src/notification/examples/`
