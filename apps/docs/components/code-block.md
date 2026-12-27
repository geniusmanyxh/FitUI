# FitCodeBlock 代码块

代码块用于展示带语法高亮的代码片段，支持行号与一键复制。高亮采用轻量自研
tokenizer，经动态 `import()` 异步按需加载（首屏不背高亮包），加载完成前以
纯文本降级渲染。相对旧版 FCodeBlock：`lang` 改为 `language`，`theme` prop
移除（随祖先 `data-fit-theme` 明暗切换），shiki + `v-html` 替换为自研
tokenizer + 文本节点渲染（无 XSS 注入面），全屏/折叠（showCode）/useMessage
依赖移除，新增 `lineNumbers` 行号能力。

## 安装及导入

```ts
import { FitCodeBlock } from '@geniusmanyxh/fit-ui/code-block'
```

子路径入口自动加载公共主题、自身及依赖组件样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitCodeBlock } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style'
```

## 基础用法

<DemoFrame demo="core/code-block/basic" title="基础用法" />

`code` 提供代码原文（复制与渲染均以此为准）；`title` 为头部标题。
`lineNumbers` 显示行号（行号 `aria-hidden`，不进入复制文本与可访问名称）。
复制按钮点击后经 clipboard API 写入（拒绝时降级 `execCommand`），
成功/失败在头部以 `role="status"` 播报「已复制/复制失败」，2 秒后复位。

## 多语言与纯文本

<DemoFrame demo="core/code-block/languages" title="多语言" />

`language` 支持 js/ts/html/css/plaintext。js/ts/html/css 走异步高亮：
tokenizer chunk 动态加载完成前纯文本降级，完成后按 token 类型着色
（comment/keyword/string/number/function/tag/attr/property/punctuation/plain）；
`code`/`language` 快速变更时仅最后一次结果生效（竞态保护）。
`plaintext` 恒为纯文本，不触发高亮加载。

## 实时 Props 调试

<DemoPanel
  demo="core/code-block/basic"
  :controls="[
    { key: 'language', label: '语言', type: 'select', default: 'js', options: [
      { label: 'js', value: 'js' }, { label: 'ts', value: 'ts' },
      { label: 'html', value: 'html' }, { label: 'css', value: 'css' },
      { label: 'plaintext', value: 'plaintext' }] },
    { key: 'title', label: '标题', type: 'text', default: '基础用法' },
    { key: 'lineNumbers', label: '行号', type: 'switch', default: false },
  ]"
/>

## Props

| 属性        | 说明                             | 类型                                             | 默认值                                                     |
| ----------- | -------------------------------- | ------------------------------------------------ | ---------------------------------------------------------- |
| code        | 代码原文（复制与渲染均以此为准） | `string`                                         | `''`                                                       |
| language    | 语言（js/ts/html/css 异步高亮）  | `'js' \| 'ts' \| 'html' \| 'css' \| 'plaintext'` | `'js'`                                                     |
| title       | 头部标题                         | `string`                                         | —（语言字典：zh-CN `'代码示例'` / en-US `'Code example'`） |
| lineNumbers | 显示行号（新增能力，旧版无行号） | `boolean`                                        | `false`                                                    |

主题不提供 prop：明暗随祖先 `data-fit-theme` 语义变量自动切换。

## Events

无（复制反馈为组件内部状态，经 `role="status"` 播报）。

## Slots

无。

## Exposes

无。

## CSS Variables

| 变量                                                      | 用途                             |
| --------------------------------------------------------- | -------------------------------- |
| `--fit-color-bg-surface` / `--fit-color-border`           | 容器背景 / 边框                  |
| `--fit-color-bg-page`                                     | 头部背景                         |
| `--fit-color-text-primary` / `--fit-color-text-secondary` | 正文、行号 / 注释、标点          |
| `--fit-color-primary`                                     | keyword 高亮                     |
| `--fit-color-success` / `--fit-color-danger`              | string 高亮 / tag 高亮、失败反馈 |
| `--fit-color-warning`                                     | number、attr 高亮                |
| `--fit-color-info`                                        | function、property 高亮          |
| `--fit-font-family-code`                                  | 代码等宽字体                     |
| `--fit-font-size-aux` / `--fit-line-height-body`          | 代码字号 / 行高                  |
| `--fit-radius-md` / `--fit-radius-sm`                     | 容器 / 复制按钮圆角              |
| `--fit-icon-size-16`                                      | 复制图标尺寸                     |
| `--fit-border-width` / `--fit-space-*`                    | 边框与间距                       |

高亮配色全部映射既有语义色变量（明暗两套对比度达标），无自创色值。

## 无障碍

- 复制按钮为原生 `<button type="button">`，`aria-label` 取语言字典（zh-CN「复制代码」/
  en-US `Copy code`）；复制结果经 `role="status"` live region 播报（语言字典：zh-CN「已复制」/
  「复制失败」/ en-US `Copied` / `Copy failed`）。
- 代码区 `<pre tabindex="0" role="group" aria-label="<title>">`：横向溢出时
  可聚焦后键盘滚动。
- 行号 `aria-hidden="true"` 且 `user-select: none`，不干扰读屏与选择复制。
- 高亮 token 为文本节点 `<span>`（非 `v-html`），无语义丢失与注入风险。
- 装饰性 SVG `aria-hidden`；明暗配色均由语义变量驱动，对比度达标。

## Vue 3.6 Vapor 使用说明

- 组件为纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 高亮 tokenizer 经动态 `import()` 异步分离为独立 chunk：首屏与未启用高亮
  （plaintext/空 code）的页面不加载高亮代码。
- 不使用 `h()` / VNode / `getCurrentInstance()`；复制降级路径创建的临时
  textarea 在 `finally` 中清理，反馈计时器随作用域销毁清除。

## 源码链接

- 组件：`packages/ui/src/code-block/code-block.vue`
- 高亮：`packages/ui/src/code-block/highlight.ts`
- 类型：`packages/ui/src/code-block/types.ts`
- 样式：`packages/ui/src/code-block/style/index.css`
- 示例：`packages/ui/src/code-block/examples/`
