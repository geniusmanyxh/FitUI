# FitDialog 对话框

对话框用于在不离开当前页面的前提下承载需要用户确认或填写的内容。FitDialog 渲染
`role="dialog"` + `aria-modal` 的模态面板，Teleport 到 body，内置焦点圈定（Tab 循环）、
关闭后焦点还原、ESC 顶层栈、body 滚动计数锁与 z-index 递增分配，遮罩/动画走设计 tokens。

## 安装及导入

```ts
import { FitDialog } from '@geniusmanyxh/fit-ui/dialog'
```

子路径入口自动加载公共主题、自身及依赖组件样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitDialog } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style'
```

## 基础用法

<DemoFrame demo="core/dialog/basic" title="基础用法" />

`v-model:open` 控制显隐。遮罩点击、ESC、关闭按钮、底部取消/确定均可关闭；
关闭后焦点还原到触发元素。`width` 数字为 px、字符串原样使用（默认 500px，
窄视口自动收缩）；`center` 垂直水平居中；`top` 控制距顶距离（默认 15vh）。

## 嵌套浮层与暗色主题

<DemoFrame demo="core/dialog/nested" title="嵌套层级 / 滚动锁 / 暗色浮层" />

Dialog / Drawer 可任意嵌套：z-index 经 `nextZIndex()` 单调递增；ESC 只关闭最顶层；
滚动锁为计数锁，全部关闭后 body overflow 才恢复；焦点逐层还原触发按钮。
内层置于 `<FitConfigProvider theme="dark">` 时，Teleport 到 body 的浮层根节点经
`teleportProps` 绑定局部暗色主题，不随外层页面主题。

## 关闭拦截与自定义插槽

<DemoFrame demo="core/dialog/custom" title="beforeClose 与插槽" />

`beforeClose` 在每次关闭前调用：返回 `false`（或 Promise resolve `false`）阻止关闭，
等待期间防重复触发。`title` / `header` / `footer` 插槽覆盖对应区域；
`destroyOnClose` 关闭时销毁正文；`draggable` 允许按住头部拖动面板。

## 实时 Props 调试

<DemoPanel
  demo="core/dialog/basic"
  :controls="[
    { key: 'center', label: '居中', type: 'switch', default: false },
    { key: 'fullscreen', label: '全屏', type: 'switch', default: false },
    { key: 'closable', label: '关闭按钮', type: 'switch', default: true },
    { key: 'closeOnClickOverlay', label: '遮罩关闭', type: 'switch', default: true },
    { key: 'closeOnPressEscape', label: 'ESC 关闭', type: 'switch', default: true },
    { key: 'showFooter', label: '底部', type: 'switch', default: true },
    { key: 'draggable', label: '可拖拽', type: 'switch', default: false },
  ]"
/>

## Props

| 属性                | 说明                                                        | 类型                                | 默认值                                            |
| ------------------- | ----------------------------------------------------------- | ----------------------------------- | ------------------------------------------------- |
| open                | 显隐（`v-model:open`）                                      | `boolean`                           | `false`                                           |
| title               | 标题（`title` 插槽优先）                                    | `string`                            | —                                                 |
| width               | 宽度：数字为 px，字符串原样使用                             | `string \| number`                  | `'500px'`                                         |
| center              | 垂直水平居中（忽略 top）                                    | `boolean`                           | `false`                                           |
| top                 | 距顶部距离（center / fullscreen 时忽略）                    | `string`                            | `'15vh'`                                          |
| fullscreen          | 全屏铺满视口                                                | `boolean`                           | `false`                                           |
| closable            | 显示关闭按钮                                                | `boolean`                           | `true`                                            |
| closeOnClickOverlay | 点击遮罩关闭                                                | `boolean`                           | `true`                                            |
| closeOnPressEscape  | ESC 关闭（仅最顶层浮层响应）                                | `boolean`                           | `true`                                            |
| showHeader          | 显示头部                                                    | `boolean`                           | `true`                                            |
| showFooter          | 显示底部（默认取消/确定按钮）                               | `boolean`                           | `true`                                            |
| cancelText          | 取消按钮文本                                                | `string`                            | —（语言字典：zh-CN `'取消'` / en-US `'Cancel'`）  |
| confirmText         | 确认按钮文本                                                | `string`                            | —（语言字典：zh-CN `'确定'` / en-US `'Confirm'`） |
| beforeClose         | 关闭前回调；false / resolve false 阻止关闭                  | `() => boolean \| Promise<boolean>` | —                                                 |
| destroyOnClose      | 关闭时销毁正文内容                                          | `boolean`                           | `false`                                           |
| lockScroll          | 锁定 body 滚动（计数锁，多层叠加安全）                      | `boolean`                           | `true`                                            |
| draggable           | 头部拖拽移动                                                | `boolean`                           | `false`                                           |
| teleport            | Teleport 到 body；false 时内联于相对定位容器（画廊/演示用） | `boolean`                           | `true`                                            |

## Events

| 事件        | 说明                             | 回调参数                                                                     |
| ----------- | -------------------------------- | ---------------------------------------------------------------------------- |
| update:open | 显隐变化（v-model:open）         | `(open: boolean)`                                                            |
| open        | 打开时触发                       | —                                                                            |
| close       | 关闭提交时触发（被拦截时不触发） | `(reason: 'close-button' \| 'overlay' \| 'escape' \| 'confirm' \| 'cancel')` |
| confirm     | 点击确定按钮时触发               | —                                                                            |
| cancel      | 点击取消按钮时触发               | —                                                                            |

## Slots

| 插槽    | 说明                                |
| ------- | ----------------------------------- |
| default | 正文内容                            |
| title   | 标题内容（优先于 title prop）       |
| header  | 整个头部（覆盖标题 + 关闭按钮区域） |
| footer  | 底部（覆盖默认取消/确定按钮）       |

## CSS Variables

| 变量                                             | 用途                    |
| ------------------------------------------------ | ----------------------- |
| `--fit-color-bg-elevated`                        | 面板背景                |
| `--fit-color-text-primary` / `-secondary`        | 正文 / 关闭按钮颜色     |
| `--fit-color-border` / `--fit-border-width`      | 面板与分隔线边框        |
| `--fit-radius-dialog`                            | 面板圆角                |
| `--fit-duration-overlay`                         | 遮罩淡入 / 面板弹入动画 |
| `--fit-space-*` / `--fit-font-*`                 | 间距与排版              |
| `--fit-control-height-sm` / `--fit-icon-size-16` | 关闭按钮尺寸 / 图标     |

遮罩与阴影色由 `--fit-dialog-mask` / `--fit-dialog-shadow` 内部变量从语义 token 派生
（明暗两套），属于实现细节；z-index 经 `nextZIndex()` 内联分配，禁硬编码。

## 无障碍

- 面板 `role="dialog"` + `aria-modal="true"`，`aria-labelledby` 关联标题
  （title prop 或 title 插槽时生成稳定 ID）。
- 打开时聚焦面板容器；Tab / Shift+Tab 在面板内循环圈定（含关闭/取消/确定按钮）；
  关闭后焦点还原到打开前的触发元素。
- ESC 经模块级顶层栈分发：多层浮层叠加时仅最顶层响应。
- 关闭按钮 `aria-label` 取语言字典（zh-CN「关闭」/ en-US `Close`），装饰 SVG `aria-hidden`；
  `focus-visible` 显示焦点环。默认取消/确定按钮文案同样取语言字典，显式 `cancelText` /
  `confirmText` 优先。
- `prefers-reduced-motion: reduce` 时禁用遮罩/面板动画。

## Vue 3.6 Vapor 使用说明

- 组件为纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 不使用 `h()` / VNode / `getCurrentInstance()`；Teleport 根节点经
  `useConfig().teleportProps` 继承局部 Provider 主题（暗色浮层）。
- z-index / 滚动锁消费 Lead 冻结的 `overlay` 模块（`nextZIndex` / `useScrollLock`），
  ESC 栈与焦点圈定位于组件内共享模块 `dialog/use-overlay.ts`。

## 源码链接

- 组件：`packages/ui/src/dialog/dialog.vue`
- 类型：`packages/ui/src/dialog/types.ts`
- 共享浮层行为：`packages/ui/src/dialog/use-overlay.ts`
- 样式：`packages/ui/src/dialog/style/index.css`
- 示例：`packages/ui/src/dialog/examples/`
