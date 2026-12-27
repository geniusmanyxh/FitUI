# FitBreadcrumb 面包屑

面包屑显示当前页面在层级结构中的位置，并支持快速返回上级。FitBreadcrumb 提供
separator prop / 插槽两种分隔符定制、`to` / `href` 链接与可选路由注入
（不做全局 Router 访问），数据驱动（`items`）与 FitBreadcrumbItem 注册双模式。

## 安装及导入

```ts
import { FitBreadcrumb, FitBreadcrumbItem } from '@geniusmanyxh/fit-ui/breadcrumb'
```

子路径入口自动加载公共主题、自身及依赖组件样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitBreadcrumb, FitBreadcrumbItem } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style'
```

## 基础用法

<DemoFrame demo="core/breadcrumb/basic" title="数据驱动与注册双模式" />

- 数据驱动：`items` 数组；`to` 为字符串时直接渲染 `href`，无 `to`/`href` 的项渲染纯文本。
- 注册模式：默认插槽内放置 `FitBreadcrumbItem`，经 provide/inject 注册收集，
  末项自动获得 `aria-current="page"` 与加重样式。
- 点击项触发 `click(item, index)`；`disabled` 项阻断点击并降低不透明度。

## 自定义分隔符与路由集成

<DemoFrame demo="core/breadcrumb/custom" title="separator 与 router 注入" />

- `separator` prop 定制分隔符文本（默认 `/`）；`separator` 插槽可渲染任意内容
  （旧 `separatorIcon` 移除，改用该插槽）。
- 路由集成经可选 `router` prop 注入（契约 `{ push, replace }`，兼容 vue-router 实例）：
  `to` 为对象时点击调用 `router.push(to)`（`replace: true` 走 `router.replace`），
  并阻止默认跳转；未注入 router 时对象 `to` 降级为纯文本。组件不访问全局 Router。
- 对象 `to` 含字符串 `path` 时派生原生 `href`（保留 link 语义与键盘可达）；
  无 `path` 的对象 `to`（如命名路由）渲染 `role="link"` + `tabindex="0"` 的锚点，
  Enter 键等效点击激活。
- `item` 作用域插槽（数据模式）可自定义每项内容，参数 `{ item, index }`。

## 实时 Props 调试

<DemoPanel
  demo="core/breadcrumb/basic"
  :controls="[
    { key: 'separator', label: '分隔符', type: 'text', default: '/' },
  ]"
/>

## Props

### FitBreadcrumb

| 属性      | 说明                                         | 类型                      | 默认值                                                 |
| --------- | -------------------------------------------- | ------------------------- | ------------------------------------------------------ |
| separator | 分隔符文本（可被 separator 插槽覆盖）        | `string`                  | `'/'`                                                  |
| items     | 数据驱动模式的面包屑项；缺省走组件注册模式   | `FitBreadcrumbItemData[]` | —                                                      |
| router    | 可选路由集成注入；缺省时对象 to 降级为纯文本 | `{ push, replace }`       | —                                                      |
| ariaLabel | nav 无障碍名称                               | `string`                  | —（语言字典：zh-CN `'面包屑'` / en-US `'Breadcrumb'`） |

`FitBreadcrumbItemData`：`{ label?: string; to?: string | Record<string, unknown>; href?: string; replace?: boolean; disabled?: boolean }`。

### FitBreadcrumbItem

| 属性     | 说明                               | 类型                                | 默认值  |
| -------- | ---------------------------------- | ----------------------------------- | ------- |
| label    | 显示文字（可被默认插槽覆盖）       | `string`                            | —       |
| to       | 路由目标（对象需配合 router 注入） | `string \| Record<string, unknown>` | —       |
| href     | 原生链接地址（优先于 to）          | `string`                            | —       |
| replace  | router 导航时是否使用 replace      | `boolean`                           | `false` |
| disabled | 是否禁用                           | `boolean`                           | `false` |

## Events

### FitBreadcrumb

| 事件  | 说明                            | 回调参数                                       |
| ----- | ------------------------------- | ---------------------------------------------- |
| click | 点击面包屑项（disabled 不触发） | `(item: FitBreadcrumbItemData, index: number)` |

### FitBreadcrumbItem

| 事件  | 说明                        | 回调参数              |
| ----- | --------------------------- | --------------------- |
| click | 点击自身（disabled 不触发） | `(event: MouseEvent)` |

## Slots

### FitBreadcrumb

| 插槽      | 说明                                                 |
| --------- | ---------------------------------------------------- |
| default   | 注册模式：放置 FitBreadcrumbItem                     |
| separator | 自定义分隔符（覆盖 separator prop）                  |
| item      | 数据模式每项内容的作用域插槽，参数 `{ item, index }` |

### FitBreadcrumbItem

| 插槽    | 说明                 |
| ------- | -------------------- |
| default | 项内容（覆盖 label） |

## Exposes

无（FitBreadcrumb / FitBreadcrumbItem 均未暴露实例方法）。

## CSS Variables

| 变量                                                                    | 用途                    |
| ----------------------------------------------------------------------- | ----------------------- |
| `--fit-color-text-secondary` / `-primary`                               | 常规项 / 末项文字色     |
| `--fit-color-primary` / `-hover`                                        | 链接 hover 色与焦点环   |
| `--fit-focus-ring-width` / `--fit-focus-ring-offset`                    | 焦点环 2px / 外偏移 2px |
| `--fit-radius-sm`                                                       | 链接焦点环圆角          |
| `--fit-space-8`                                                         | 分隔符左右间距          |
| `--fit-font-family` / `--fit-font-size-body` / `--fit-line-height-body` | 字体排版                |
| `--fit-duration-fast`                                                   | 颜色过渡时长            |

明暗两套由容器 `data-fit-theme` 驱动，颜色全部走语义 tokens，无硬编码色值。

## 无障碍

- `nav` 地标 `aria-label` 取语言字典（zh-CN「面包屑」/ en-US `Breadcrumb`，可用 `ariaLabel` 覆盖）+
  `ol role="list"` 有序层级语义。
- 末项 `aria-current="page"`；分隔符 `aria-hidden="true"` 不被朗读。
- 链接项渲染原生 `<a>`，支持 Tab 聚焦与 Enter 激活；`disabled` 项标注
  `aria-disabled="true"` 且链接 `tabindex="-1"` 移出焦点序列。
- `focus-visible` 显示 2px 焦点环；axe 明暗两主题零严重违规。

## Vue 3.6 Vapor 使用说明

- 组件为纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 注册模式经 `hasInjectionContext()` 守卫的 provide/inject 完成，不做 VNode 插槽解析。
- 禁全局 Router 访问：路由能力经 `router` prop 显式注入，SSR / 无路由环境安全降级。

## 源码链接

- 组件：`packages/ui/src/breadcrumb/breadcrumb.vue`、`breadcrumb-item.vue`
- 类型：`packages/ui/src/breadcrumb/types.ts`
- 样式：`packages/ui/src/breadcrumb/style/index.css`
- 示例：`packages/ui/src/breadcrumb/examples/`
