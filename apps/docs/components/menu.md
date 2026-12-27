# FitMenu 导航菜单

导航菜单用于站点或后台的页面导航。FitMenu 提供 vertical / horizontal 两种方向、
collapse 折叠（原生 title 提示）、递归子菜单（uniqueOpened 互斥、hover 触发）、
`v-model` 激活跟踪与完整的键盘导航；数据驱动（`items` 递归）与
FitMenuItem / FitSubMenu 注册双模式。

## 安装及导入

```ts
import { FitMenu, FitMenuItem, FitSubMenu } from '@geniusmanyxh/fit-ui/menu'
```

子路径入口自动加载公共主题、自身及依赖组件样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitMenu, FitMenuItem, FitSubMenu } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style'
```

## 基础用法

<DemoFrame demo="core/menu/basic" title="纵向菜单与子菜单" />

- 数据驱动：`items` 数组，含 `children` 的项渲染为子菜单（递归展开）。
- `v-model` 绑定激活项标识；`default-openeds` 指定初始展开的子菜单；
  `unique-opened` 使同级子菜单互斥展开。
- `disabled` 项走原生 `disabled`，不可点击、不参与键盘导航。

## 横向菜单与 hover 触发

<DemoFrame demo="core/menu/horizontal" title="horizontal 与 menu-trigger" />

`mode="horizontal"` 渲染横向导航条，顶级子菜单以下拉浮层展开；
`menu-trigger="hover"` 时鼠标移入立即展开、移出 300ms 延迟收起（仅 horizontal 生效，
vertical 恒为 click 触发）。

## 折叠与注册模式

<DemoFrame demo="core/menu/collapse" title="collapse 与组件注册模式" />

- `collapse` 折叠为仅图标窄条，文字经原生 `title` 提示，子菜单内容整体隐藏。
- 注册模式：默认插槽内放置 `FitMenuItem` / `FitSubMenu`（子级经 FitSubMenu 默认插槽传入），
  经 provide/inject 注册收集，卸载即注销。
- 图标为结构化数据（`FitIconData`），不做运行时 require / 字符串图标名解析。

## 实时 Props 调试

<DemoPanel
  demo="core/menu/basic"
  :controls="[
    { key: 'mode', label: '方向', type: 'select', default: 'vertical', options: [
      { label: 'vertical', value: 'vertical' }, { label: 'horizontal', value: 'horizontal' }] },
    { key: 'collapse', label: '折叠', type: 'switch', default: false },
    { key: 'uniqueOpened', label: '互斥展开', type: 'switch', default: true },
    { key: 'menuTrigger', label: '子菜单触发', type: 'select', default: 'click', options: [
      { label: 'click', value: 'click' }, { label: 'hover', value: 'hover' }] },
  ]"
/>

## Props

### FitMenu

| 属性           | 说明                                       | 类型                         | 默认值                                                        |
| -------------- | ------------------------------------------ | ---------------------------- | ------------------------------------------------------------- |
| mode           | 菜单方向                                   | `'vertical' \| 'horizontal'` | `'vertical'`                                                  |
| collapse       | 是否折叠（仅显示图标，原生 title 提示）    | `boolean`                    | `false`                                                       |
| items          | 数据驱动模式的菜单项；缺省走组件注册模式   | `FitMenuItemData[]`          | —                                                             |
| modelValue     | 当前激活菜单项标识（v-model）              | `string`                     | —                                                             |
| defaultOpeneds | 初始展开的子菜单 index 数组                | `string[]`                   | —                                                             |
| uniqueOpened   | 同级子菜单是否互斥展开                     | `boolean`                    | `false`                                                       |
| menuTrigger    | 子菜单触发方式（hover 仅 horizontal 生效） | `'click' \| 'hover'`         | `'click'`                                                     |
| ariaLabel      | nav 无障碍名称                             | `string`                     | —（语言字典：zh-CN `'导航菜单'` / en-US `'Navigation menu'`） |

`FitMenuItemData`：`{ key: string; label?: string; icon?: FitIconData; disabled?: boolean; children?: FitMenuItemData[] }`。

### FitMenuItem

| 属性     | 说明                           | 类型          | 默认值    |
| -------- | ------------------------------ | ------------- | --------- |
| index    | 唯一标识（旧 key 更名）        | `string`      | —（必填） |
| label    | 菜单文字（可被默认插槽覆盖）   | `string`      | —         |
| icon     | 图标数据（可被 icon 插槽覆盖） | `FitIconData` | —         |
| disabled | 是否禁用                       | `boolean`     | `false`   |

### FitSubMenu

Props 与 FitMenuItem 相同（`index` / `label` / `icon` / `disabled`），子级经默认插槽传入。

## Events

| 事件              | 说明                            | 回调参数        |
| ----------------- | ------------------------------- | --------------- |
| update:modelValue | 激活项变化（v-model）           | `(key: string)` |
| select            | 菜单项被选中（disabled 不触发） | `(key: string)` |
| open              | 子菜单展开                      | `(key: string)` |
| close             | 子菜单收起                      | `(key: string)` |

FitMenuItem / FitSubMenu：无（交互事件统一由 FitMenu 发出）。

## Slots

### FitMenu

| 插槽    | 说明                                    |
| ------- | --------------------------------------- |
| default | 注册模式：放置 FitMenuItem / FitSubMenu |

### FitMenuItem

| 插槽    | 说明                   |
| ------- | ---------------------- |
| default | 菜单文字（覆盖 label） |
| icon    | 图标（覆盖 icon prop） |

### FitSubMenu

| 插槽    | 说明                     |
| ------- | ------------------------ |
| default | 子级菜单项               |
| title   | 子菜单标题（覆盖 label） |
| icon    | 图标（覆盖 icon prop）   |

## Exposes

无（FitMenu / FitMenuItem / FitSubMenu 均未暴露实例方法）。

## CSS Variables

| 变量                                                           | 用途                              |
| -------------------------------------------------------------- | --------------------------------- |
| `--fit-color-primary` / `-hover`                               | 激活 / hover 文字色               |
| `--fit-color-text-primary` / `-secondary`                      | 菜单文字 / 箭头颜色               |
| `--fit-color-bg-surface` / `-elevated`                         | 菜单底色 / 横向下拉浮层底色       |
| `--fit-color-border`                                           | 纵向右边线 / 横向下边线与浮层边框 |
| `--fit-control-height-lg`                                      | 菜单项高度 44px                   |
| `--fit-icon-size-16`                                           | 图标容器尺寸                      |
| `--fit-radius-md`                                              | 下拉浮层圆角                      |
| `--fit-focus-ring-width`                                       | 焦点环 2px（内偏移避免裁切）      |
| `--fit-space-*` / `--fit-border-width` / `--fit-duration-fast` | 间距、层级缩进、边框与过渡        |

组件内部变量 `--_fit-menu-*`（层级缩进、hover/激活底色、浮层阴影）为实现细节，
不属于公开 API。明暗两套由容器 `data-fit-theme` 驱动，组件不设 theme prop
（旧 `theme="dark"` 及自定义颜色 props 移除，见迁移说明）。

## 无障碍

- 语义选型：`nav aria-label`（缺省取语言字典：zh-CN「导航菜单」/ en-US `Navigation menu`）+
  `ul role="list"` + 原生 `<button>` 菜单项，
  而非 `role="menu"/"menuitem"`——本组件面向页面导航（nav 地标）而非应用命令菜单，
  button 保留 Tab 逐项链焦与原生 Enter/Space 激活，axe 明暗两主题零严重违规。
- 键盘：vertical `Up` / `Down`、horizontal `Left` / `Right` 在可见可用项间循环移动焦点；
  `Home` / `End` 跳首尾；展开 vertical `Right` / horizontal `Down`，
  收起 vertical `Left` / horizontal `Up`（子项收起最近父级并聚焦父标题）；
  `Enter` / `Space` 原生激活。
- 子菜单标题 `aria-expanded` + `aria-controls` 关联子列表；激活项 `aria-current="page"`。
- `disabled` 走原生属性；折叠态文字隐藏但保留原生 `title` 提示与按钮可访问名。

## Vue 3.6 Vapor 使用说明

- 组件为纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 递归子菜单经 provide/inject 注册表实现（FitSubMenu 向子级 provide 层级上下文），
  不做 VNode 插槽解析，不使用 `h()` / `getCurrentInstance()`。
- 禁运行时 require：图标以结构化 `FitIconData` 静态传入。

## 源码链接

- 组件：`packages/ui/src/menu/menu.vue`、`menu-item.vue`、`sub-menu.vue`
- 类型：`packages/ui/src/menu/types.ts`
- 样式：`packages/ui/src/menu/style/index.css`
- 示例：`packages/ui/src/menu/examples/`
