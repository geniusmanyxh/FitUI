# FitProgress 进度条

进度条用于展示任务进度。FitProgress 支持线形 / 环形 / 仪表盘（270° 弧）三种形态、
百分比钳制（0-100）、状态色、自定义颜色与格式、不确定态循环动画与条纹流动；
`role="progressbar"` + aria 数值语义完整，颜色全部走语义 tokens，明暗主题自动适配。

## 安装及导入

```ts
import { FitProgress } from '@geniusmanyxh/fit-ui/progress'
```

子路径入口自动加载公共主题、自身及依赖组件样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitProgress } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style'
```

## 基础用法

<DemoFrame demo="core/progress/basic" title="线形 / 状态色 / 内部文本 / 百分比更新" />

演示框由 DemoFrame 提供：同步更新的示例源码、一键复制、独立打开 Playground；
明暗模式跟随文档站主题切换，独立打开时可经 URL `?theme=light|dark` 指定。

```vue
<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitProgress } from '@geniusmanyxh/fit-ui/progress'

const percentage = ref(40)
</script>

<template>
  <FitProgress :percentage="percentage" aria-label="任务进度" />
  <FitProgress :percentage="100" status="success" aria-label="成功进度" />
  <FitProgress :percentage="50" text-inside :stroke-width="18" aria-label="内部文本" />
</template>
```

`percentage` 越界自动钳制到 0-100；`status` 取值 `success / warning / exception`
（exception 映射 danger 语义色）。

## 环形与仪表盘

<DemoFrame demo="core/progress/circle" title="circle / dashboard / format" />

`type="circle"` 整圆、`type="dashboard"` 270° 弧（缺口朝下）；`width` 控制画布尺寸，
`strokeWidth` 控制弧线粗细；`format` 自定义显示文本。

## 自定义颜色 / 条纹 / 不确定态

<DemoFrame demo="core/progress/custom" title="分段色 / format / striped / indeterminate" />

`color` 字符串直用；数组按百分比取段。`striped` 条纹、`stripedFlow` 流动动画；
`indeterminate` 循环动画（不输出 `aria-valuenow`），`duration` 控制周期。

## 实时 Props 调试

<DemoPanel
  demo="core/progress/basic"
  :controls="[
    { key: 'percentage', label: '百分比', type: 'text', default: 40 },
    { key: 'status', label: '状态', type: 'select', default: '', options: [
      { label: '无', value: '' }, { label: 'success', value: 'success' },
      { label: 'warning', value: 'warning' }, { label: 'exception', value: 'exception' }] },
    { key: 'textInside', label: '内部文本', type: 'switch', default: false },
    { key: 'striped', label: '条纹', type: 'switch', default: false },
  ]"
/>

## Props

| 属性            | 说明                                                       | 类型                                    | 默认值                                             |
| --------------- | ---------------------------------------------------------- | --------------------------------------- | -------------------------------------------------- |
| percentage      | 百分比（越界自动钳制到 0-100）                             | `number`                                | `0`                                                |
| type            | 形态                                                       | `'line' \| 'circle' \| 'dashboard'`     | `'line'`                                           |
| status          | 状态色（exception 映射 danger）                            | `'success' \| 'warning' \| 'exception'` | —                                                  |
| strokeWidth     | 进度条宽度（线形 px 高度；环形 viewBox 单位）              | `number`                                | `6`                                                |
| textInside      | 文本置于进度条内部（仅线形）                               | `boolean`                               | `false`                                            |
| width           | 环形 / 仪表盘画布尺寸（px）                                | `number`                                | `126`                                              |
| showText        | 显示文本                                                   | `boolean`                               | `true`                                             |
| color           | 自定义进度色：字符串或分段数组（按百分比取段）             | `string \| string[]`                    | —                                                  |
| backgroundColor | 轨道背景色                                                 | `string`                                | `var(--fit-color-border)`                          |
| format          | 自定义文本格式函数                                         | `(percentage: number) => string`        | —                                                  |
| indeterminate   | 不确定态：循环动画，不输出 aria-valuenow                   | `boolean`                               | `false`                                            |
| duration        | 不确定态动画周期（ms）                                     | `number`                                | `3000`                                             |
| striped         | 条纹样式（仅线形）                                         | `boolean`                               | `false`                                            |
| stripedFlow     | 条纹流动动画（隐含 striped）                               | `boolean`                               | `false`                                            |
| ariaLabel       | 无障碍名称；外部 `aria-labelledby` 经 attrs 透传时优先生效 | `string`                                | —（语言字典：zh-CN `'进度'` / en-US `'Progress'`） |

## Events

| 事件  | 说明       | 回调参数     |
| ----- | ---------- | ------------ |
| click | 根节点点击 | `MouseEvent` |

## Slots

| 插槽    | 说明                        |
| ------- | --------------------------- |
| default | 覆盖显示文本（format 之外） |

## Exposes

无。

## CSS Variables

| 变量                                                                  | 用途                             |
| --------------------------------------------------------------------- | -------------------------------- |
| `--fit-color-primary`                                                 | 默认进度色                       |
| `--fit-color-success` / `--fit-color-warning` / `--fit-color-danger`  | 状态色（exception 映射 danger）  |
| `--fit-color-border`                                                  | 轨道默认背景（明暗两套自动切换） |
| `--fit-color-text-primary`                                            | 文本颜色                         |
| `--fit-color-on-primary`                                              | 内部文本 / 条纹高光混合基色      |
| `--fit-space-4` / `--fit-space-8` / `--fit-space-16`                  | 文本留白 / 条形间距 / 条纹周期   |
| `--fit-font-family` / `--fit-font-size-aux` / `--fit-line-height-aux` | 排版                             |

## 无障碍

- 根节点 `role="progressbar"`，`aria-valuemin="0"` / `aria-valuemax="100"` /
  `aria-valuenow` 随百分比联动；`indeterminate` 时不输出 `aria-valuenow`。
- 默认 `aria-label` 取语言字典（zh-CN「进度」/ en-US `Progress`），可用 `ariaLabel` 属性自定义；
  外部传入 `aria-labelledby` 时经 attrs 透传到根节点，按 ARIA 规范优先于 `aria-label` 生效。
- 环形 / 仪表盘 svg 装饰性 `aria-hidden`，数值经文本与 aria 语义传达。

## Vue 3.6 Vapor 使用说明

- 纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 环形几何（半径 / 周长 / dashoffset / 弧路径）全部纯 computed，无 DOM 查询、无实例依赖。

## 源码链接

- 组件：`packages/ui/src/progress/progress.vue`
- 类型：`packages/ui/src/progress/types.ts`
- 样式：`packages/ui/src/progress/style/index.css`
- 示例：`packages/ui/src/progress/examples/`
