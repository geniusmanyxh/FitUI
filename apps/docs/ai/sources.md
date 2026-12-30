# FitAiSources 来源引用列表

来源引用列表用于展示回答引用的文档来源：序号、标题、站点与摘要，并支持点击跳转。
组件为受控展示组件：点击来源 emit `source-click` 携带整项 `FitAiSource`；若提供 `url`
且通过安全校验（仅允许 `http:` / `https:` 绝对 URL 或站内相对路径），渲染为
`target="_blank"` + `rel="noopener noreferrer"` 的外链；`javascript:` / `data:` 等危险协议
降级为普通按钮，不渲染 `href`、不触发导航，仅触发 `source-click` 事件。

## 安装及导入

```ts
import { FitAiSources } from '@geniusmanyxh/fit-ai/sources'
import type { FitAiSource } from '@geniusmanyxh/fit-ai'
```

子路径入口自动加载公共主题与自身样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitAiSources } from '@geniusmanyxh/fit-ai'
import '@geniusmanyxh/fit-ai/style'
```

## 基础用法

<DemoFrame demo="ai/sources/basic" title="基础用法" />

`sources` 接收 `FitAiSource[]`（`id` / `title` 必填，`url` / `snippet` / `site` 可选）。
列表采用 `<ol>` 语义，序号徽标 `aria-hidden`；标题链接可访问名称即标题文本。
无 `url` 的来源渲染为触发按钮，点击仅 emit `source-click`。

## 详细来源与折叠

<DemoFrame demo="ai/sources/rich" title="站点 / 摘要与 max 折叠" />

`site` 与 `snippet` 展示文档信息；`max` 为正整数时默认展示前 `max` 条（小数向下取整，
非正数/非有限值视为不限制），超出时提供「展开其余 N 条来源 / 收起来源」切换按钮，
按钮带 `aria-expanded`。`max` 缺省或大于等于来源数量时不渲染切换按钮。

## 安全 URL 校验

<DemoFrame demo="ai/sources/unsafe-url" title="安全 URL 校验" />

仅允许以下地址渲染为外链：

- `http://` 或 `https://` 绝对 URL（必须带 `//` 且可被 `URL` 解析出主机名）；
- 站内相对路径：`/path`、`./path`、`../path`、`?query`、`#hash` 或无协议的裸路径
  （不含冒号、反斜杠与控制字符）。

协议相对地址（`//host`）、`javascript:`、`data:`、`vbscript:`、`file:`、`mailto:`、`tel:`、
`blob:`、含控制字符/反斜杠或畸形协议写法均被拒绝：渲染为 `<button type="button">`（带
`is-unsafe` 样式），不产生 `href`，不会导航，仅触发 `source-click` 事件。

## Props

| 属性    | 说明                                                | 类型            | 默认值                                               |
| ------- | --------------------------------------------------- | --------------- | ---------------------------------------------------- |
| sources | 来源列表（受控）                                    | `FitAiSource[]` | 必填                                                 |
| label   | 可访问名称（根节点 aria-label）                     | `string`        | —（AI 语言字典：zh-CN `'来源'` / en-US `'Sources'`） |
| max     | 默认最多展示条数（正整数）；超出折叠并提供展开/收起 | `number`        | —（不限制）                                          |

### FitAiSource

| 字段    | 说明                                | 类型     |
| ------- | ----------------------------------- | -------- |
| id      | 唯一标识                            | `string` |
| title   | 来源标题（链接/触发按钮可访问名称） | `string` |
| url     | 来源地址（仅安全 URL 渲染为外链）   | `string` |
| snippet | 文档摘要（可选）                    | `string` |
| site    | 站点名称/域名（可选）               | `string` |

## Events

| 事件         | 说明                                              | 回调参数                |
| ------------ | ------------------------------------------------- | ----------------------- |
| source-click | 点击来源（外链、无链接与危险 URL 降级按钮均触发） | `(source: FitAiSource)` |

## Slots

| 插槽  | 说明                                                            | 作用域参数                               |
| ----- | --------------------------------------------------------------- | ---------------------------------------- |
| item  | 自定义单项内容（替换默认链接/按钮与站点摘要，保留列表项与序号） | `{ source: FitAiSource; index: number }` |
| empty | 无来源时的内容（提供时渲染根节点与空态，否则隐藏根节点）        | 无                                       |

## Exposes

无。

## CSS Variables

| 变量                                                        | 用途                                |
| ----------------------------------------------------------- | ----------------------------------- |
| `--fit-space-20`                                            | 序号徽标尺寸                        |
| `--fit-radius-md` / `--fit-radius-sm` / `--fit-radius-pill` | 列表项 / 控件 / 序号徽标圆角        |
| `--fit-color-bg-surface` / `--fit-color-bg-page`            | 列表项背景 / 序号徽标背景           |
| `--fit-color-border`                                        | 列表项描边                          |
| `--fit-color-primary` / `-hover` / `-active`                | 链接、切换按钮与交互态              |
| `--fit-color-text-primary` / `--fit-color-text-secondary`   | 标题 / 站点、摘要与序号             |
| `--fit-text-body-size` / `--fit-text-aux-size`              | 标题 / 摘要与序号字号（含行高别名） |
| `--fit-font-weight-medium`                                  | 序号字重                            |
| `--fit-icon-size-14`                                        | 外链图标尺寸                        |
| `--fit-motion-duration-fast` / `--fit-motion-ease-standard` | 过渡时长与缓动                      |
| `--fit-focus-ring-width` / `--fit-focus-ring-offset`        | 焦点环宽度 / 外偏移                 |
| `--fit-border-width` / `--fit-space-*`                      | 边框与间距                          |

组件内部变量 `--_fit-ai-sources-*` 为实现细节，不属于公开 API。

## 无障碍

- 根节点 `role="group"` + `aria-label`（`label` prop，缺省取 AI 语言字典：zh-CN「来源」/
  en-US `Sources`）；列表使用 `<ol>` / `<li>` 语义，序号徽标 `aria-hidden="true"`。
- 安全 URL 渲染为 `<a>`，可访问名称为标题文本，`target="_blank"` 且
  `rel="noopener noreferrer"`；无链接或危险 URL 渲染为原生 `<button type="button">`，
  键盘 Enter/Space 可触发 `source-click`。
- 折叠切换按钮为原生 `<button>`，`aria-expanded` 反映展开状态，文案包含剩余数量。
- 空数组且未提供 `empty` 插槽时根节点不渲染；提供 `empty` 插槽时渲染空态内容。
- 聚焦显示焦点环；动效遵守 `prefers-reduced-motion`。

## Vue 3.6 Vapor 使用说明

- 组件为纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 不使用 `h()` / VNode / `getCurrentInstance()`，无 `v-html` 与 HTML 注入。
- URL 安全校验在组件内部完成，危险协议不会写入 `href` 或任何可导航属性。

## 源码链接

- 组件：`packages/ai/src/sources/sources.vue`
- 类型：`packages/ai/src/sources/types.ts`
- 安全校验：`packages/ai/src/sources/safe-url.ts`
- 样式：`packages/ai/src/sources/style/index.css`
- 示例：`packages/ai/src/sources/examples/`
