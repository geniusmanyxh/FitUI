# FitPopover 气泡卡片

Popover 用于在触发元素附近承载较丰富的标题与正文内容。FitPopover 渲染
`role="dialog"` 的**非模态**气泡面板，Teleport 到 body，`aria-labelledby` 关联标题；
不锁滚动、不圈焦点，外部点击与 ESC 经共享顶层栈仅最顶层响应，关闭后焦点还原触发器。
定位与 Tooltip 共用 `computePosition`，视口溢出自动 flip / shift，嵌套层级经 `nextZIndex()` 递增。

## 安装及导入

```ts
import { FitPopover } from '@geniusmanyxh/fit-ui/popover'
```

子路径入口自动加载公共主题、自身及依赖组件样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitPopover } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style'
```

## 基础用法

<DemoFrame demo="core/popover/basic" title="基础用法" />

默认 `trigger="click"`：点击触发器开合，再次点击、外部点击、ESC 均可关闭。
`title` / `content` 提供文本，`title` / `content` 插槽优先；`width` 数字为 px、
字符串原样生效（默认 180）；`show-arrow` 控制指向箭头；`disabled` 不响应触发。
`v-model:open` 可受控读写显隐。

## 触发方式

<DemoFrame demo="core/popover/trigger" title="hover / focus / manual" />

`trigger="hover"` 悬停打开，指针移入浮层取消关闭延时；`trigger="focus"` 聚焦打开、
失焦关闭；`trigger="manual"` **仅受 `v-model:open` 控制**——点击触发器不打开，
且豁免外部点击 / ESC 自动关闭（由外部逻辑全权决定显隐）。

## 嵌套与暗色主题

<DemoFrame demo="core/popover/nested" title="嵌套层级 / 暗色浮层" />

Popover 可嵌套：z-index 经 `nextZIndex()` 单调递增；ESC 与外部点击只关闭最顶层；
焦点逐层还原触发器。内层置于 `<FitConfigProvider theme="dark">` 时，Teleport 到 body
的浮层根节点经 `teleportProps` 绑定局部暗色主题，不随外层页面主题。

## 实时 Props 调试

<DemoPanel
  demo="core/popover/basic"
  :controls="[
    {
      key: 'trigger',
      label: '触发方式',
      type: 'select',
      default: 'click',
      options: [
        { label: 'click', value: 'click' },
        { label: 'hover', value: 'hover' },
        { label: 'focus', value: 'focus' },
        { label: 'manual', value: 'manual' },
      ],
    },
    {
      key: 'placement',
      label: '方位',
      type: 'select',
      default: 'bottom',
      options: [
        { label: 'top', value: 'top' },
        { label: 'bottom', value: 'bottom' },
        { label: 'left', value: 'left' },
        { label: 'right', value: 'right' },
      ],
    },
    { key: 'showArrow', label: '箭头', type: 'switch', default: true },
    { key: 'disabled', label: '禁用', type: 'switch', default: false },
  ]"
/>

## Props

| 属性      | 说明                                                        | 类型                                        | 默认值     |
| --------- | ----------------------------------------------------------- | ------------------------------------------- | ---------- |
| open      | 显隐（`v-model:open`）                                      | `boolean`                                   | `false`    |
| title     | 标题文本（`title` 插槽优先）                                | `string`                                    | `''`       |
| content   | 内容文本（`content` 插槽优先）                              | `string`                                    | `''`       |
| placement | 弹出方位（视口溢出自动 flip/shift）                         | `FitPlacement`（12 方位）                   | `'bottom'` |
| width     | 面板宽度：数字为 px，字符串原样生效                         | `number \| string`                          | `180`      |
| trigger   | 触发方式（manual 仅受 v-model 控制）                        | `'click' \| 'hover' \| 'focus' \| 'manual'` | `'click'`  |
| offset    | 与触发器的间距 px                                           | `number`                                    | `12`       |
| showArrow | 显示指向触发器的箭头                                        | `boolean`                                   | `true`     |
| disabled  | 禁用：不响应触发，打开中置 true 立即关闭                    | `boolean`                                   | `false`    |
| delay     | 打开延迟 ms（hover/focus 触发生效）                         | `number`                                    | `0`        |
| hideDelay | 关闭延迟 ms（指针移入浮层可取消）                           | `number`                                    | `200`      |
| teleport  | Teleport 到 body；false 时内联于相对定位容器（画廊/演示用） | `boolean`                                   | `true`     |

## Events

| 事件        | 说明                     | 回调参数                                       |
| ----------- | ------------------------ | ---------------------------------------------- |
| update:open | 显隐变化（v-model:open） | `(open: boolean)`                              |
| open        | 打开时触发               | —                                              |
| close       | 关闭时触发               | `(reason: 'outside' \| 'escape' \| 'trigger')` |

## Slots

| 插槽    | 说明                            |
| ------- | ------------------------------- |
| default | 触发器元素                      |
| title   | 标题内容（优先于 title prop）   |
| content | 正文内容（优先于 content prop） |

## Exposes

无。显隐经 `v-model:open` 受控读写，不提供实例方法。

## CSS Variables

| 变量                                        | 用途            |
| ------------------------------------------- | --------------- |
| `--fit-color-bg-elevated`                   | 面板 / 箭头背景 |
| `--fit-color-text-primary` / `-secondary`   | 标题 / 正文颜色 |
| `--fit-color-border` / `--fit-border-width` | 面板与箭头边框  |
| `--fit-radius-md`                           | 面板圆角        |
| `--fit-space-*` / `--fit-font-*`            | 间距与排版      |
| `--fit-duration-fast`                       | 淡入动画        |

阴影色由 `--fit-popover-shadow` 内部变量从语义 token 派生（明暗两套），属于实现细节；
z-index 经 `nextZIndex()` 内联分配，禁硬编码。

## 无障碍

- 面板 `role="dialog"`（非模态，不带 aria-modal），`aria-labelledby` 关联标题
  （title prop 或 title 插槽时生成稳定 ID）。
- 外部点击与 ESC 经模块级顶层栈分发：多层浮层叠加时仅最顶层响应；关闭后焦点还原
  到打开前的触发元素（仅当焦点仍在浮层内或已回落 body 时，避免抢焦点）。
- 非模态：不锁 body 滚动、不圈定焦点。`trigger="manual"` 豁免外部点击 / ESC 自动关闭。
- `prefers-reduced-motion: reduce` 时禁用淡入动画。

## Vue 3.6 Vapor 使用说明

- 组件为纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 不使用 `h()` / VNode / `getCurrentInstance()`；Teleport 根节点经
  `useConfig().teleportProps` 继承局部 Provider 主题（暗色浮层）。
- 定位接线复用 `tooltip/use-floating.ts`，外部点击顶层栈位于 `popover/use-outside-close.ts`
  （Dropdown 复用），ESC 栈复用 `dialog/use-overlay.ts`；z-index 消费 `overlay` 的 `nextZIndex()`。

## 源码链接

- 组件：`packages/ui/src/popover/popover.vue`
- 类型：`packages/ui/src/popover/types.ts`
- 外部点击顶层栈：`packages/ui/src/popover/use-outside-close.ts`
- 样式：`packages/ui/src/popover/style/index.css`
- 示例：`packages/ui/src/popover/examples/`
