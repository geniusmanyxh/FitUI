# FitAiMarkdown AI Markdown 渲染

面向 AI 回答内容的 Markdown 渲染组件：markdown-it 解析（`html:false`
原始 HTML 转义、linkify 关闭、软换行开启），链接协议白名单
http/https/mailto/tel（其余渲染为纯文本），外链自动加
`rel="noopener noreferrer"`（http/https 另加 `target="_blank"`）。
代码块高亮经 shiki `import('shiki')` **按需异步加载**：无受支持语言代码块的
页面不加载 shiki；加载完成前以等宽纯文本降级，完成后按 token 语义类着色。
`content` 增量更新按顶层块重渲染（流式友好）：未变化块的 DOM 不重建。

## 安装及导入

```ts
import { FitAiMarkdown } from '@geniusmanyxh/fit-ai/markdown'
```

子路径入口自动加载公共主题、自身及依赖组件样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitAiMarkdown } from '@geniusmanyxh/fit-ai'
import '@geniusmanyxh/fit-ai/style'
```

## 基础用法

<DemoFrame demo="ai/markdown/basic" title="基础用法" />

`content` 提供 Markdown 原文（受控 prop）。支持标题、加粗/斜体、列表、
引用、表格、行内代码、链接与图片；软换行渲染为换行（`breaks:true`）。
原始 HTML（如 `<script>`、`<img onerror>`）一律转义为文本，不产生注入面；
`javascript:`/`data:` 等白名单外协议链接被中和为纯文本；图片仅放行
http/https 与相对地址，其余降级为 alt 文本。

## 代码块高亮

<DemoFrame demo="ai/markdown/code" title="代码块高亮" />

受支持语言（js/ts/json/yaml/html/css/bash/python/go/rust 等常见语言，
含 js→javascript、ts→typescript、py→python、sh→bash 别名）走 shiki
异步高亮：chunk 动态加载完成前等宽纯文本降级，完成后按语义类着色
（comment/keyword/string/number/function/tag/attr/property/punctuation/plain，
配色映射既有语义色变量，明暗两套自动切换）。`plaintext` 与未知语言恒为
纯文本，不触发 shiki 加载；content 快速连续变更时仅最后一次结果生效
（竞态保护），组件卸载后异步结果被丢弃。

## 流式增量渲染

<DemoFrame demo="ai/markdown/streaming" title="流式增量" />

`content` 为受控 prop：业务侧把模型流式返回的文本逐步追加到 `content`
即可（演示页用内联 timer 模拟，组件本身不发模型请求）。渲染按顶层块
分组 keyed 更新：追加内容只更新变化块与新增块，既有块 DOM 节点保留，
避免整树重建；代码块在流式补全后异步高亮。

## 安全渲染

<DemoFrame demo="ai/markdown/security" title="安全渲染" />

原始 HTML（`<script>`、`<img onerror>`）被转义为文本；
`javascript:`/`data:` 链接被中和为纯文本；不安全图片降级为 alt 文本；
安全外链正常渲染并携带 `rel="noopener noreferrer"`。

## 实时 Props 调试

<DemoPanel
  demo="ai/markdown/basic"
  :controls="[
    { key: 'content', label: 'Markdown 原文', type: 'text', default: '# 回答标题' },
  ]"
/>

## Props

| 属性    | 说明                                      | 类型     | 默认值 |
| ------- | ----------------------------------------- | -------- | ------ |
| content | Markdown 原文（受控，流式追加由父级驱动） | `string` | `''`   |

主题不提供 prop：明暗随祖先 `data-fit-theme` 语义变量自动切换。

## Events

无。

## Slots

无。

## Exposes

无。

## CSS Variables

| 变量                                                      | 用途                           |
| --------------------------------------------------------- | ------------------------------ |
| `--fit-color-text-primary` / `--fit-color-text-secondary` | 正文 / 引用、注释、标点        |
| `--fit-color-primary` / `--fit-color-primary-hover`       | 链接、keyword 高亮             |
| `--fit-color-success` / `--fit-color-danger`              | string 高亮 / tag 高亮         |
| `--fit-color-warning`                                     | number、attr 高亮              |
| `--fit-color-info`                                        | function、property 高亮        |
| `--fit-color-bg-page`                                     | 行内代码、代码块、表头背景     |
| `--fit-color-border`                                      | 代码块边框、表格线、引用左边线 |
| `--fit-font-family-code`                                  | 代码等宽字体                   |
| `--fit-font-size-body` / `--fit-font-size-aux`            | 正文 / 代码字号                |
| `--fit-radius-md` / `--fit-radius-sm`                     | 代码块 / 行内代码、图片圆角    |
| `--fit-focus-ring-width` / `--fit-focus-ring-offset`      | 链接与代码块焦点环             |
| `--fit-border-width` / `--fit-space-*`                    | 边框与间距                     |

高亮配色全部映射既有语义色变量（与基础库 CodeBlock 同一映射），无自创色值。

## 无障碍

- 链接为真实 `<a>`（外链 `rel="noopener noreferrer"`），焦点环可见。
- 代码块 `<pre tabindex="0" role="group" aria-label="...">`：`aria-label` 取 AI 语言字典
  （zh-CN「{语言} 代码块」/ 无语言「代码块」；en-US `{lang} code block` / `Code block`），
  横向溢出时可聚焦后键盘滚动。
- 图片带 alt（markdown-it 从 `![alt]` 提取）；不安全图片降级为 alt 文本。
- 高亮 token 为文本节点 `<span>`；非代码块 HTML 由 markdown-it 在
  `html:false` 下渲染（原始 HTML 已转义），无脚本注入面。
- 明暗配色均由语义变量驱动，对比度达标。

## Vue 3.6 Vapor 使用说明

- 组件为纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- shiki 经动态 `import('shiki')` 异步分离为独立 chunk：首屏与无受支持
  语言代码块的页面不加载 shiki；加载失败优雅降级为等宽纯文本。
- 不使用 `h()` / VNode / `getCurrentInstance()`；异步高亮带竞态序号保护，
  卸载后（`onScopeDispose`）不再写入状态。
- 流式场景：`content` 受控更新即可，组件按顶层块增量渲染，无需额外 API。

## 源码链接

- 组件：`packages/ai/src/markdown/markdown.vue`
- 解析：`packages/ai/src/markdown/parse.ts`
- 类型：`packages/ai/src/markdown/types.ts`
- 样式：`packages/ai/src/markdown/style/index.css`
- 示例：`packages/ai/src/markdown/examples/`
