# FitDropdown 下拉菜单

Dropdown 用于把一组操作收纳到触发器后的菜单中。由 `FitDropdown` + `FitDropdownMenu` +
`FitDropdownItem` 三件套组成：触发器 `role="button"` + `aria-haspopup="menu"` / `aria-expanded`，
菜单 `role="menu"`、菜单项 `role="menuitem"`，Teleport 到 body。**非模态**：不锁滚动、不圈焦点；
ArrowUp/Down/Home/End 循环导航（跳过禁用项）、ESC 与外部点击经共享顶层栈仅最顶层响应，
关闭后焦点还原触发器。菜单项经**显式注册表**导航，不读 `$el` / DOM 推断父子关系。

## 安装及导入

```ts
import { FitDropdown, FitDropdownMenu, FitDropdownItem } from '@geniusmanyxh/fit-ui/dropdown'
```

子路径入口自动加载公共主题、自身及依赖组件样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitDropdown, FitDropdownMenu, FitDropdownItem } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style'
```

## 基础用法

<DemoFrame demo="core/dropdown/basic" title="基础用法" />

`#trigger` 插槽放触发器、`#menu` 插槽放 `FitDropdownMenu` + 若干 `FitDropdownItem`。
默认 `trigger="click"`：点击开合，点击菜单项触发 `command` 事件并按 `hideOnClick`
（默认 true）关闭；外部点击、ESC 也可关闭。`FitDropdownItem` 的 `command` 为命令标识，
`disabled` 禁用（导航跳过）、`divided` 在本项上方显示分隔线。`v-model:open` 可受控。

::: warning 触发器插槽必须放非交互元素
触发器 wrapper 自身是 `role="button"` 的交互容器，`#trigger` 插槽内**不得嵌可聚焦后代**
（如 `FitButton`、原生 `<button>`、`<a href>`），否则违反 ARIA 嵌套交互约束，触发
axe `nested-interactive`（serious）。给内层元素加 `tabindex="-1"` 或 `aria-hidden`
**无法消除**该违规（负 tabindex 仍可被辅助技术聚焦）。
正确用法：插槽放非交互元素（如 `<span>操作</span>`）——wrapper 已自带按钮样式
（高度 / 边框 / 圆角 / 明暗 hover-active / focus-visible 焦点环 / 禁用半透明）与全部
键盘交互，无需也不应再包一层按钮。
:::

## 键盘导航

<DemoFrame demo="core/dropdown/keyboard" title="键盘可达 / hideOnClick=false" />

触发器上 Enter / Space / ArrowDown 打开并聚焦首个可用项，ArrowUp 打开并聚焦末项；
菜单内 ArrowDown / ArrowUp 循环移动（跳过禁用项），Home / End 直达首 / 末项，
Enter / Space 选中，Tab 移出关闭（不抢焦点），ESC 关闭并还原焦点。
`hide-on-click="false"` 时点选菜单项不关闭，适合多选场景。

## 悬停触发

<DemoFrame demo="core/dropdown/hover" title="hover 展开" />

`trigger="hover"` 悬停展开，指针移入菜单取消关闭延时（固定 200ms），移出后关闭；
键盘 Enter / 方向键始终可打开。`placement` 控制菜单方位（默认 bottom-start）。

## 实时 Props 调试

<DemoPanel
  demo="core/dropdown/basic"
  :controls="[
    {
      key: 'trigger',
      label: '触发方式',
      type: 'select',
      default: 'click',
      options: [
        { label: 'click', value: 'click' },
        { label: 'hover', value: 'hover' },
      ],
    },
    {
      key: 'placement',
      label: '方位',
      type: 'select',
      default: 'bottom-start',
      options: [
        { label: 'bottom-start', value: 'bottom-start' },
        { label: 'bottom-end', value: 'bottom-end' },
        { label: 'top-start', value: 'top-start' },
        { label: 'top-end', value: 'top-end' },
      ],
    },
    { key: 'hideOnClick', label: '点选关闭', type: 'switch', default: true },
    { key: 'disabled', label: '禁用', type: 'switch', default: false },
  ]"
/>

## FitDropdown Props

| 属性        | 说明                                                        | 类型                      | 默认值           |
| ----------- | ----------------------------------------------------------- | ------------------------- | ---------------- |
| open        | 显隐（`v-model:open`）                                      | `boolean`                 | `false`          |
| placement   | 菜单方位（视口溢出自动 flip/shift）                         | `FitPlacement`（12 方位） | `'bottom-start'` |
| trigger     | 触发方式（键盘 Enter/方向键始终可开）                       | `'click' \| 'hover'`      | `'click'`        |
| disabled    | 禁用：不响应触发，打开中置 true 立即关闭                    | `boolean`                 | `false`          |
| hideOnClick | 点击菜单项后是否关闭菜单                                    | `boolean`                 | `true`           |
| offset      | 与触发器的间距 px                                           | `number`                  | `4`              |
| teleport    | Teleport 到 body；false 时内联于相对定位容器（画廊/演示用） | `boolean`                 | `true`           |

## FitDropdown Events

| 事件        | 说明                     | 回调参数                                                          |
| ----------- | ------------------------ | ----------------------------------------------------------------- |
| update:open | 显隐变化（v-model:open） | `(open: boolean)`                                                 |
| open        | 打开时触发               | —                                                                 |
| close       | 关闭时触发               | `(reason: 'outside' \| 'escape' \| 'item' \| 'trigger' \| 'tab')` |
| command     | 点击带 command 的菜单项  | `(value: string \| number)`                                       |

## FitDropdown Slots

| 插槽    | 说明                         |
| ------- | ---------------------------- |
| trigger | 触发器元素                   |
| menu    | 菜单（须放 FitDropdownMenu） |

## FitDropdownItem Props

| 属性     | 说明                                                         | 类型               | 默认值  |
| -------- | ------------------------------------------------------------ | ------------------ | ------- |
| command  | 命令标识：点击经 command 事件回传；缺省仅按 hideOnClick 关闭 | `string \| number` | —       |
| disabled | 禁用：不响应点击、键盘导航跳过                               | `boolean`          | `false` |
| divided  | 在本项上方显示分隔线                                         | `boolean`          | `false` |

## FitDropdownMenu / FitDropdownItem Events

无（菜单项点击经父级 `FitDropdown` 的 `command` 事件统一回传）。

## FitDropdownMenu / FitDropdownItem Slots

| 组件            | 插槽    | 说明       |
| --------------- | ------- | ---------- |
| FitDropdownMenu | default | 菜单项列表 |
| FitDropdownItem | default | 菜单项内容 |

## Exposes

无（FitDropdown / FitDropdownMenu / FitDropdownItem 三件套均不暴露实例方法）。
显隐经 `v-model:open` 受控读写，菜单项命令经 `command` 事件回传。

## CSS Variables

| 变量                                        | 用途                      |
| ------------------------------------------- | ------------------------- |
| `--fit-color-bg-elevated`                   | 菜单背景                  |
| `--fit-color-bg-surface`                    | 菜单项 hover / focus 背景 |
| `--fit-color-text-primary` / `-secondary`   | 菜单项 / 禁用项颜色       |
| `--fit-color-border` / `--fit-border-width` | 菜单边框与分隔线          |
| `--fit-color-primary`                       | 焦点环                    |
| `--fit-radius-md` / `--fit-radius-sm`       | 菜单 / 菜单项圆角         |
| `--fit-space-*` / `--fit-font-*`            | 间距与排版                |
| `--fit-duration-fast`                       | 淡入动画                  |

阴影色由 `--fit-dropdown-shadow` 内部变量从语义 token 派生（明暗两套），属于实现细节；
z-index 经 `nextZIndex()` 内联分配，禁硬编码。

## 无障碍

- 触发器 `role="button"` + `aria-haspopup="menu"` / `aria-expanded` / `aria-controls`
  关联菜单 ID；禁用时 `tabindex="-1"` + `aria-disabled="true"`。
- 菜单 `role="menu"`、菜单项 `role="menuitem"`（`tabindex="-1"`，经 roving focus 导航）；
  ArrowUp/Down/Home/End 循环导航跳过禁用项，Enter/Space 选中，Tab 移出关闭。
- ESC 与外部点击经模块级顶层栈分发：多层浮层叠加时仅最顶层响应；关闭后焦点还原触发器
  （Tab 移出除外，按浏览器默认顺序走焦点）。
- 非模态：不锁 body 滚动、不圈定焦点。`prefers-reduced-motion: reduce` 时禁用淡入动画。

## Vue 3.6 Vapor 使用说明

- 组件为纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 不使用 `h()` / VNode / `getCurrentInstance()` / `$el`；菜单项经 provide/inject 上下文
  **显式注册**进导航表（setup 顺序即视觉顺序），卸载即注销，禁 DOM 推断父子关系。
- Teleport 根节点经 `useConfig().teleportProps` 继承局部 Provider 主题；定位复用
  `tooltip/use-floating.ts`，外部点击栈复用 `popover/use-outside-close.ts`，ESC 栈复用
  `dialog/use-overlay.ts`；z-index 消费 `overlay` 的 `nextZIndex()`。

## 源码链接

- 组件：`packages/ui/src/dropdown/{dropdown,dropdown-menu,dropdown-item}.vue`
- 类型：`packages/ui/src/dropdown/types.ts`
- 上下文：`packages/ui/src/dropdown/context.ts`
- 样式：`packages/ui/src/dropdown/style/index.css`
- 示例：`packages/ui/src/dropdown/examples/`
