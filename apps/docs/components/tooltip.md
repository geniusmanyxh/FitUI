# FitTooltip 文字提示

Tooltip 用于在悬停或聚焦触发元素时展示简短的辅助说明。FitTooltip 渲染
`role="tooltip"` 的轻量浮层，Teleport 到 body，触发器经 `aria-describedby` 关联浮层；
**非模态**：不锁滚动、不圈焦点，ESC 经共享顶层栈仅最顶层响应。定位由共享
`computePosition` 纯函数计算，视口空间不足自动 flip / shift。

## 安装及导入

```ts
import { FitTooltip } from '@geniusmanyxh/fit-ui/tooltip'
```

子路径入口自动加载公共主题、自身及依赖组件样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitTooltip } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style'
```

## 基础用法

<DemoFrame demo="core/tooltip/basic" title="基础用法" />

默认 `trigger="hover"`：指针悬停打开，移出后经 `hideDelay`（默认 200ms）关闭；
键盘 focus 同样触发（focusin 打开 / focusout 关闭），ESC 可立即关闭。
`delay` 控制打开延迟；`disabled` 不响应任何触发，打开中置 true 立即关闭。
`v-model:open` 可受控读写显隐。

## 12 方位

<DemoFrame demo="core/tooltip/placement" title="placement 方位矩阵" />

`placement` 支持 12 方位（top / bottom / left / right × start / 居中 / end）。
浮层根节点以 `data-placement` 标注实际生效方位；空间充足时与请求方位一致。

## 贴边自动翻转

<DemoFrame demo="core/tooltip/edge" title="视口边缘 flip" />

触发器贴近视口边缘、请求方位空间不足时自动翻转到对侧（top→bottom、
bottom→top、left→right），随后 shift 平移保证浮层完整落在视口内。
`offset` 控制与触发器的间距（默认 8px）。

## 实时 Props 调试

<DemoPanel
  demo="core/tooltip/basic"
  :controls="[
    {
      key: 'placement',
      label: '方位',
      type: 'select',
      default: 'top',
      options: [
        { label: 'top', value: 'top' },
        { label: 'bottom', value: 'bottom' },
        { label: 'left', value: 'left' },
        { label: 'right', value: 'right' },
      ],
    },
    {
      key: 'trigger',
      label: '触发方式',
      type: 'select',
      default: 'hover',
      options: [
        { label: 'hover', value: 'hover' },
        { label: 'focus', value: 'focus' },
        { label: 'manual', value: 'manual' },
      ],
    },
    { key: 'disabled', label: '禁用', type: 'switch', default: false },
  ]"
/>

## Props

| 属性      | 说明                                                        | 类型                             | 默认值    |
| --------- | ----------------------------------------------------------- | -------------------------------- | --------- |
| open      | 显隐（`v-model:open`）                                      | `boolean`                        | `false`   |
| content   | 提示文本                                                    | `string`                         | `''`      |
| placement | 弹出方位（视口溢出自动 flip/shift）                         | `FitPlacement`（12 方位）        | `'top'`   |
| trigger   | 触发方式（hover 兼键盘 focus；manual 仅受 v-model 控制）    | `'hover' \| 'focus' \| 'manual'` | `'hover'` |
| delay     | 打开延迟 ms                                                 | `number`                         | `0`       |
| hideDelay | 关闭延迟 ms（指针移入浮层可取消）                           | `number`                         | `200`     |
| offset    | 与触发器的间距 px                                           | `number`                         | `8`       |
| disabled  | 禁用：不响应触发，打开中置 true 立即关闭                    | `boolean`                        | `false`   |
| teleport  | Teleport 到 body；false 时内联于相对定位容器（画廊/演示用） | `boolean`                        | `true`    |

## Events

| 事件        | 说明                     | 回调参数                                  |
| ----------- | ------------------------ | ----------------------------------------- |
| update:open | 显隐变化（v-model:open） | `(open: boolean)`                         |
| open        | 打开时触发               | —                                         |
| close       | 关闭时触发               | `(reason: 'escape' \| 'leave' \| 'blur')` |

## Slots

| 插槽    | 说明       |
| ------- | ---------- |
| default | 触发器元素 |

## Exposes

无。显隐经 `v-model:open` 受控读写，不提供实例方法。

## CSS Variables

| 变量                                     | 用途             |
| ---------------------------------------- | ---------------- |
| `--fit-color-text-primary`               | 浮层背景（反色） |
| `--fit-color-bg-page`                    | 浮层文字（反色） |
| `--fit-radius-sm`                        | 浮层圆角         |
| `--fit-space-4` / `--fit-space-8`        | 浮层内边距       |
| `--fit-font-*` / `--fit-line-height-aux` | 排版             |
| `--fit-duration-fast`                    | 淡入动画         |

阴影色由 `--fit-tooltip-shadow` 内部变量从语义 token 派生（明暗两套），属于实现细节；
z-index 经 `nextZIndex()` 内联分配，禁硬编码。

## 无障碍

- 浮层 `role="tooltip"`；打开时触发器 wrapper 绑 `aria-describedby` 指向浮层稳定 ID，
  关闭即移除。
- 键盘 focus 与 hover 等效触发；ESC 经模块级顶层栈分发，多层浮层叠加时仅最顶层响应。
- 非模态：不锁 body 滚动、不圈定焦点，关闭不抢焦点。
- `prefers-reduced-motion: reduce` 时禁用淡入动画。

## Vue 3.6 Vapor 使用说明

- 组件为纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 不使用 `h()` / VNode / `getCurrentInstance()`；Teleport 根节点经
  `useConfig().teleportProps` 继承局部 Provider 主题（暗色浮层）。
- 定位接线共享 `tooltip/use-floating.ts`（Popover/Dropdown 复用），纯计算位于
  Lead 冻结的 `overlay/position.ts`（`computePosition`），z-index 消费 `overlay` 的
  `nextZIndex()`；ESC 顶层栈复用 `dialog/use-overlay.ts`。

## 源码链接

- 组件：`packages/ui/src/tooltip/tooltip.vue`
- 类型：`packages/ui/src/tooltip/types.ts`
- 共享定位接线：`packages/ui/src/tooltip/use-floating.ts`
- 样式：`packages/ui/src/tooltip/style/index.css`
- 示例：`packages/ui/src/tooltip/examples/`
