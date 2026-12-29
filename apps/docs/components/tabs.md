# FitTabs 标签页

标签页用于在同一区域内切换并列的内容视图。FitTabs 提供数据驱动（`tabs` + 具名插槽）
与 FitTabPane 父子注册（provide/inject）双模式，`line` / `card` 两种视觉类型，
closable / addable 编辑态、lazy 懒渲染、切换守卫与完整的键盘导航。

## 安装及导入

```ts
import { FitTabs, FitTabPane } from '@geniusmanyxh/fit-ui/tabs'
```

子路径入口自动加载公共主题、自身及依赖组件样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitTabs, FitTabPane } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style'
```

## 基础用法

<DemoFrame demo="core/tabs/basic" title="数据驱动与注册双模式" />

- 数据驱动：传 `tabs` 数组（`name` 为唯一标识），面板内容经与 `name` 同名的具名插槽提供。
- 注册模式：默认插槽内放置 `FitTabPane`，经 provide/inject 注册收集（不做 VNode 插槽解析）。
- `v-model` 绑定激活名；未指定时默认激活第一个可用标签。`disabled` 标签不可点击、
  不参与键盘循环。

## 卡片类型与等宽拉伸

<DemoFrame demo="core/tabs/card" title="card 型与 stretch" />

`type="card"` 渲染卡片式标签与描边内容区；`stretch` 使标签等宽拉伸占满导航区。
旧版 `default` 型更名为 `line`（默认值）；`border-card` 与 `tabPosition` 已移除（见迁移说明）。

## 可关闭、新增与懒渲染

<DemoFrame demo="core/tabs/features" title="编辑态与 lazy" />

- `closable` 显示关闭图标（可被单项 `closable` 覆盖），`addable` 显示新增按钮，
  `editable` 同时启用两者；组件只发 `tab-remove` / `tab-add` 事件，增删数据由使用方维护。
  单项 `closable: true` 可在全局 `closable: false` 时独立启用该项关闭图标
  （旧版需全局开启才生效，2.0 为增强型语义差异）。
- `lazy` 面板首次激活才渲染，之后保持挂载（`v-show` 切换，不销毁）；
  未激活过的 lazy 面板不设置 `aria-controls` 关联。
- `beforeLeave(newName, oldName)` 返回 `false`（或 resolve `false`）可阻断切换，支持异步。

## 实时 Props 调试

<DemoPanel
  demo="core/tabs/basic"
  :controls="[
    { key: 'type', label: '类型', type: 'select', default: 'line', options: [
      { label: 'line', value: 'line' }, { label: 'card', value: 'card' }] },
    { key: 'closable', label: '可关闭', type: 'switch', default: false },
    { key: 'addable', label: '可新增', type: 'switch', default: false },
    { key: 'stretch', label: '等宽拉伸', type: 'switch', default: false },
    { key: 'scrollable', label: '横向滚动', type: 'switch', default: false },
  ]"
/>

## Props

### FitTabs

| 属性        | 说明                                               | 类型                                                | 默认值                                           |
| ----------- | -------------------------------------------------- | --------------------------------------------------- | ------------------------------------------------ |
| tabs        | 数据驱动模式的标签项；缺省走 FitTabPane 注册模式   | `FitTabItem[]`                                      | —                                                |
| modelValue  | 当前激活标签名（v-model）                          | `string \| number`                                  | 首个可用标签                                     |
| type        | 视觉类型                                           | `'line' \| 'card'`                                  | `'line'`                                         |
| closable    | 标签是否可关闭（单项 `closable` 优先）             | `boolean`                                           | `false`                                          |
| addable     | 是否显示新增按钮                                   | `boolean`                                           | `false`                                          |
| editable    | 编辑态：同时启用 closable 与 addable               | `boolean`                                           | `false`                                          |
| scrollable  | 导航是否横向滚动                                   | `boolean`                                           | `false`                                          |
| stretch     | 标签是否等宽拉伸                                   | `boolean`                                           | `false`                                          |
| ariaLabel   | tablist 无障碍名称                                 | `string`                                            | —（语言字典：zh-CN `'标签页'` / en-US `'Tabs'`） |
| beforeLeave | 切换前钩子，返回 false（或 resolve false）阻断切换 | `(newName, oldName) => boolean \| Promise<boolean>` | —                                                |

`FitTabItem`：`{ name: string | number; label: string; disabled?: boolean; closable?: boolean; lazy?: boolean }`。

### FitTabPane

| 属性     | 说明                               | 类型               | 默认值                |
| -------- | ---------------------------------- | ------------------ | --------------------- |
| label    | 标签文字                           | `string`           | —（必填）             |
| name     | 唯一标识                           | `string \| number` | 取 `label`            |
| disabled | 是否禁用                           | `boolean`          | `false`               |
| closable | 是否可关闭                         | `boolean`          | 继承 FitTabs closable |
| lazy     | 是否延迟渲染（首次激活后保持挂载） | `boolean`          | `false`               |

## Events

| 事件              | 说明                              | 回调参数                   |
| ----------------- | --------------------------------- | -------------------------- |
| update:modelValue | 激活名变化（v-model）             | `(name: string \| number)` |
| change            | 激活标签切换后触发                | `(name: string \| number)` |
| tab-click         | 标签被点击（含点击当前激活标签）  | `(name: string \| number)` |
| tab-add           | 点击新增按钮                      | 无                         |
| tab-remove        | 点击关闭图标或按 Delete/Backspace | `(name: string \| number)` |

FitTabPane：无。

## Slots

### FitTabs

| 插槽         | 说明                                               |
| ------------ | -------------------------------------------------- |
| default      | 注册模式：放置 FitTabPane                          |
| `[tab.name]` | 数据模式：与标签 `name` 同名的具名插槽渲染面板内容 |

### FitTabPane

| 插槽    | 说明     |
| ------- | -------- |
| default | 面板内容 |

## Exposes

无（FitTabs / FitTabPane 均未暴露实例方法）。

## CSS Variables

| 变量                                                      | 用途                               |
| --------------------------------------------------------- | ---------------------------------- |
| `--fit-color-primary` / `-hover`                          | 激活指示器、激活/hover 文字色      |
| `--fit-color-text-primary` / `-secondary`                 | 标签文字 / 关闭图标颜色            |
| `--fit-color-border` / `--fit-color-bg-page` / `-surface` | card 型边框与标签/内容底色         |
| `--fit-control-height-md` / `-sm`                         | 标签高度 36px / 新增按钮 28px      |
| `--fit-radius-sm` / `--fit-radius-md`                     | card 标签上圆角 / 内容区下圆角     |
| `--fit-icon-size-16`                                      | 关闭图标容器尺寸                   |
| `--fit-focus-ring-width` / `--fit-focus-ring-offset`      | 焦点环 2px / 外偏移 2px            |
| `--fit-space-*` / `--fit-border-width`                    | 间距与边框宽度                     |
| `--fit-duration-fast` / `--fit-duration-base`             | 颜色过渡 / line 指示器 scaleX 动画 |

组件内部变量 `--_fit-tabs-*` 为实现细节，不属于公开 API。
激活指示器动画（transform 过渡）明暗两套通用，颜色随语义 tokens 切换。

## 无障碍

- `role="tablist"` / `"tab"` / `"tabpanel"` 完整语义；`aria-selected` 标注激活态，
  `aria-controls` / `aria-labelledby` 双向关联标签与面板（未激活的 lazy 面板暂不关联）。
  tablist 的 `aria-label` 缺省取语言字典（zh-CN「标签页」/ en-US `Tabs`），新增按钮 `aria-label`
  取语言字典（zh-CN「新增标签页」/ en-US `Add tab`）。
- roving tabindex：激活标签 `tabindex="0"`，其余 `-1`，Tab 键只进入激活标签。
- 键盘：`Left` / `Right` 循环切换（跳过 disabled）、`Home` / `End` 跳首尾、
  `Delete` / `Backspace` 移除可关闭标签；切换同时移动焦点。
- 禁用标签走原生 `disabled`；关闭图标 `aria-hidden`，经键盘 Delete 提供等效操作。
- `focus-visible` 显示 2px 焦点环；axe 明暗两主题零严重违规。

## Vue 3.6 Vapor 使用说明

- 组件为纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 父子注册经 `hasInjectionContext()` 守卫的 provide/inject 完成，不做 VNode 插槽解析，
  不使用 `h()` / `getCurrentInstance()`。
- 旧版 `key` 字段移除，统一以 `name` 作为唯一标识；`tabClick` 事件更名 `tab-click`。

## 源码链接

- 组件：`packages/ui/src/tabs/tabs.vue`、`tab-pane.vue`
- 类型：`packages/ui/src/tabs/types.ts`
- 样式：`packages/ui/src/tabs/style/index.css`
- 示例：`packages/ui/src/tabs/examples/`
