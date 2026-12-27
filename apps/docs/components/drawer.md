# FitDrawer 抽屉

抽屉从视口边缘滑出，用于承载表单、详情等需要保留主页面上下文的内容。FitDrawer 渲染
`role="dialog"` + `aria-modal` 的贴边面板，Teleport 到 body，焦点圈定/焦点还原/ESC 顶层栈/
滚动计数锁/z-index 递增与 FitDialog 共享同一套浮层契约，可与 Dialog 任意嵌套。

## 安装及导入

```ts
import { FitDrawer } from '@geniusmanyxh/fit-ui/drawer'
```

子路径入口自动加载公共主题、自身及依赖组件样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitDrawer } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style'
```

## 基础用法

<DemoFrame demo="core/drawer/basic" title="基础用法" />

`v-model:open` 控制显隐，默认从右侧滑出、md 档（500px）宽。遮罩点击、ESC、
关闭按钮均可关闭；`showFooter` 显示底部（默认单个关闭按钮，footer 插槽覆盖）。
关闭后焦点还原到触发元素。

## 方向与尺寸

<DemoFrame demo="core/drawer/directions" title="四方向与尺寸档位" />

`position` 取 `left` / `right` / `top` / `bottom`（默认 right）；`size` 取
`sm`（300px）/ `md`（500px）/ `lg`（700px）或自定义数字 px：left/right 控制宽度、
top/bottom 控制高度。`mask` 关闭遮罩时面板不拦截背后交互（`is-maskless`）。

## 实时 Props 调试

<DemoPanel
  demo="core/drawer/basic"
  :controls="[
    { key: 'position', label: '方向', type: 'select', default: 'right', options: [
      { label: 'left', value: 'left' }, { label: 'right', value: 'right' },
      { label: 'top', value: 'top' }, { label: 'bottom', value: 'bottom' }] },
    { key: 'size', label: '尺寸', type: 'select', default: 'md', options: [
      { label: 'sm', value: 'sm' }, { label: 'md', value: 'md' }, { label: 'lg', value: 'lg' }] },
    { key: 'mask', label: '遮罩', type: 'switch', default: true },
    { key: 'maskClosable', label: '遮罩关闭', type: 'switch', default: true },
    { key: 'closeOnPressEscape', label: 'ESC 关闭', type: 'switch', default: true },
    { key: 'showFooter', label: '底部', type: 'switch', default: false },
  ]"
/>

## Props

| 属性               | 说明                                                        | 类型                                     | 默认值    |
| ------------------ | ----------------------------------------------------------- | ---------------------------------------- | --------- |
| open               | 显隐（`v-model:open`）                                      | `boolean`                                | `false`   |
| position           | 滑出方向                                                    | `'left' \| 'right' \| 'top' \| 'bottom'` | `'right'` |
| size               | 尺寸档位或自定义 px（left/right 宽度、top/bottom 高度）     | `'sm' \| 'md' \| 'lg' \| number`         | `'md'`    |
| title              | 标题（header 插槽覆盖整个头部）                             | `string`                                 | —         |
| closable           | 显示关闭按钮                                                | `boolean`                                | `true`    |
| mask               | 渲染遮罩                                                    | `boolean`                                | `true`    |
| maskClosable       | 点击遮罩关闭                                                | `boolean`                                | `true`    |
| closeOnPressEscape | ESC 关闭（仅最顶层浮层响应）                                | `boolean`                                | `true`    |
| showFooter         | 显示底部（默认单个关闭按钮；footer 插槽也触发显示）         | `boolean`                                | `false`   |
| beforeClose        | 关闭前回调；false / resolve false 阻止关闭                  | `() => boolean \| Promise<boolean>`      | —         |
| destroyOnClose     | 关闭时销毁正文内容                                          | `boolean`                                | `false`   |
| lockScroll         | 锁定 body 滚动（计数锁，多层叠加安全）                      | `boolean`                                | `true`    |
| teleport           | Teleport 到 body；false 时内联于相对定位容器（画廊/演示用） | `boolean`                                | `true`    |

## Events

| 事件        | 说明                             | 回调参数                                            |
| ----------- | -------------------------------- | --------------------------------------------------- |
| update:open | 显隐变化（v-model:open）         | `(open: boolean)`                                   |
| open        | 打开时触发                       | —                                                   |
| close       | 关闭提交时触发（被拦截时不触发） | `(reason: 'close-button' \| 'overlay' \| 'escape')` |

## Slots

| 插槽    | 说明                                |
| ------- | ----------------------------------- |
| default | 正文内容                            |
| header  | 整个头部（覆盖标题 + 关闭按钮区域） |
| footer  | 底部（覆盖默认关闭按钮）            |

## CSS Variables

| 变量                                             | 用途                    |
| ------------------------------------------------ | ----------------------- |
| `--fit-color-bg-elevated`                        | 面板背景                |
| `--fit-color-text-primary` / `-secondary`        | 正文 / 关闭按钮颜色     |
| `--fit-color-border` / `--fit-border-width`      | 面板贴边边框与分隔线    |
| `--fit-duration-overlay`                         | 遮罩淡入 / 面板滑入动画 |
| `--fit-space-*` / `--fit-font-*`                 | 间距与排版              |
| `--fit-control-height-sm` / `--fit-icon-size-16` | 关闭按钮尺寸 / 图标     |

遮罩与阴影色由 `--fit-drawer-mask` / `--fit-drawer-shadow` 内部变量从语义 token 派生
（明暗两套），属于实现细节；z-index 经 `nextZIndex()` 内联分配，禁硬编码。

## 无障碍

- 面板 `role="dialog"` + `aria-modal="true"`，title prop（且未覆盖 header 插槽）时
  `aria-labelledby` 关联标题稳定 ID。
- 打开时聚焦面板容器；Tab / Shift+Tab 面板内循环圈定；关闭后焦点还原触发元素。
- ESC 顶层栈与 Dialog 共享：嵌套 Drawer/Dialog 时仅最顶层响应。
- 关闭按钮 `aria-label` 与默认 footer 文案取语言字典（zh-CN「关闭」/ en-US `Close`）；
  `focus-visible` 焦点环；`prefers-reduced-motion: reduce` 时禁用动画。

## 从 1.x FDrawer 迁移

- `visible` → `v-model:open`；`rtl/ltr/ttb/btt` → `position="right/left/top/bottom"`；
  `small/medium/large` → `size="sm/md/lg"`。
- 移除 `footer` prop（改 `showFooter` + footer 插槽）、`opened`/`closed` 事件
  （统一 `open`/`close`）、`zIndex`/`appendTo`/`modalClass`（层级与挂载由浮层模块统一管理）。

## Vue 3.6 Vapor 使用说明

- 组件为纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- Teleport 根节点经 `useConfig().teleportProps` 继承局部 Provider 主题（暗色浮层）。
- 浮层行为与 FitDialog 共享：`overlay` 模块（nextZIndex/useScrollLock，Lead 冻结件）+
  `dialog/use-overlay.ts`（ESC 顶层栈/焦点圈定/稳定 ID）。

## 源码链接

- 组件：`packages/ui/src/drawer/drawer.vue`
- 类型：`packages/ui/src/drawer/types.ts`
- 样式：`packages/ui/src/drawer/style/index.css`
- 示例：`packages/ui/src/drawer/examples/`
