# FitRadio 单选框

单选框用于在一组互斥选项中选择其一。FitRadio 基于原生 `<input type="radio">` 语义 +
自定义视觉；FitRadioGroup 承载选中值并提供组内互斥、方向键切换与上下文默认值。

## 安装及导入

```ts
import { FitRadio, FitRadioGroup } from '@geniusmanyxh/fit-ui/radio'
```

子路径入口自动加载公共主题、自身及依赖组件样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitRadio, FitRadioGroup } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style'
```

## 基础用法

<DemoFrame demo="core/radio/basic" title="基础用法" />

`v-model` 与 `value` 全等比较判定选中。独立使用时可通过 `name` 共享原生同名组，
获得浏览器原生的方向键互斥切换；`disabled` 走原生属性，`readonly` 阻断选择但保持可聚焦。

## 单选框组

<DemoFrame demo="core/radio/group" title="单选框组与尺寸" />

FitRadioGroup 的 `v-model` 承载选中值，组内自动生成唯一原生 `name`，
方向键（↑↓←→）在组内切换并互斥。组的 `size` / `disabled` 作为子项默认值，
子项显式 props 优先。

## 实时 Props 调试

<DemoPanel
  demo="core/radio/basic"
  :controls="[
    { key: 'size', label: '尺寸', type: 'select', default: 'md', options: [
      { label: 'sm', value: 'sm' }, { label: 'md', value: 'md' }, { label: 'lg', value: 'lg' }] },
    { key: 'disabled', label: '禁用', type: 'switch', default: false },
    { key: 'readonly', label: '只读', type: 'switch', default: false },
    { key: 'status', label: '校验状态', type: 'select', default: '', options: [
      { label: '无', value: '' }, { label: 'error', value: 'error' },
      { label: 'success', value: 'success' }, { label: 'warning', value: 'warning' }] },
  ]"
/>

## Props

### FitRadio

| 属性       | 说明                                                      | 类型                                | 默认值                                   |
| ---------- | --------------------------------------------------------- | ----------------------------------- | ---------------------------------------- |
| modelValue | 选中值（v-model）；组内由组承载                           | `string \| number \| boolean`       | —                                        |
| value      | 本选项的值（必填，与 modelValue 全等比较）                | `string \| number \| boolean`       | —                                        |
| label      | 标签文本（默认插槽优先）                                  | `string`                            | —                                        |
| disabled   | 禁用（原生 disabled，阻断选择）                           | `boolean`                           | `false`（可继承组 / FormItem）           |
| readonly   | 只读（`is-readonly` + `aria-disabled`，阻断选择但可聚焦） | `boolean`                           | `false`                                  |
| size       | 尺寸档位                                                  | `'sm' \| 'md' \| 'lg'`              | `'md'`（可继承组 / FormItem / 全局配置） |
| status     | 校验状态（边框着色）                                      | `'error' \| 'success' \| 'warning'` | —（可继承 FormItem）                     |
| name       | 原生 input name；组内自动使用组的唯一 name                | `string`                            | —                                        |

生效值优先级：显式 props > RadioGroup 上下文 > FormItem 上下文 > FitConfigProvider（仅 size）> 组件默认。

### FitRadioGroup

| 属性       | 说明                               | 类型                          | 默认值           |
| ---------- | ---------------------------------- | ----------------------------- | ---------------- |
| modelValue | 选中值（v-model）                  | `string \| number \| boolean` | —                |
| disabled   | 整组禁用                           | `boolean`                     | —                |
| size       | 子单选框默认尺寸                   | `'sm' \| 'md' \| 'lg'`        | —                |
| name       | 原生组 name；缺省自动生成唯一 name | `string`                      | 自动生成的唯一值 |

## Events

| 事件              | 说明                                                        | 回调参数                               |
| ----------------- | ----------------------------------------------------------- | -------------------------------------- |
| update:modelValue | 选中值变化（v-model）                                       | `(value: string \| number \| boolean)` |
| change            | 用户选中本项时触发（重复选中 / disabled / readonly 不触发） | `(value: string \| number \| boolean)` |

FitRadioGroup 同名事件回调参数为组选中值。

## Slots

| 插槽    | 说明                          |
| ------- | ----------------------------- |
| default | 标签内容（优先于 label prop） |

FitRadioGroup：仅 `default`。

## Exposes

| 方法    | 说明               |
| ------- | ------------------ |
| focus() | 聚焦内部原生 input |
| blur()  | 失焦内部原生 input |

FitRadioGroup：无。

## CSS Variables

| 变量                                                           | 用途                       |
| -------------------------------------------------------------- | -------------------------- |
| `--fit-icon-size-14` / `-16` / `-20`                           | 单选圆点尺寸（随尺寸档位） |
| `--fit-color-primary` / `-hover` / `-active`                   | 选中态描边 / 圆点及交互态  |
| `--fit-color-on-primary`                                       | 选中态内圆点颜色           |
| `--fit-color-success` / `warning` / `danger`                   | status 边框着色            |
| `--fit-color-bg-surface` / `--fit-color-border-control`        | 未选中背景 / 边框          |
| `--fit-color-text-primary`                                     | 标签文字                   |
| `--fit-focus-ring-width` / `--fit-focus-ring-offset`           | 焦点环 2px / 外偏移 2px    |
| `--fit-border-width` / `--fit-space-*` / `--fit-duration-fast` | 边框、间距与过渡时长       |

组件内部变量 `--_fit-radio-*` 为实现细节，不属于公开 API。

## 无障碍

- 原生 `<input type="radio">` 承载语义与键盘：同名组内方向键切换互斥、Space 选中、Tab 进出组。
- 组容器 `role="radiogroup"`；组内自动生成唯一 `name`，无需手动管理 roving tabindex。
- `disabled` 走原生属性；`readonly` 经 `is-readonly` 状态类标识并阻断选择，保持可聚焦。
  原生 radio 角色不支持 `aria-readonly`（axe aria-allowed-attr），只读改经
  `aria-disabled="true"` 传达：辅助技术会播报"不可用"（近似只读语义，属有意取舍）；
  不设原生 `disabled`，保持可聚焦、值可被读取。
- `status="error"` 标注 `aria-invalid`；置于 FitFormItem 内时错误提示经 `aria-describedby` 关联。
- `focus-visible` 显示 2px 焦点环、外偏移 2px；装饰性圆点 `aria-hidden`。

## Vue 3.6 Vapor 使用说明

- 组件为纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 不使用 `h()` / VNode / `getCurrentInstance()`；组 / 表单上下文经 `hasInjectionContext()`
  守卫的类型安全 Symbol 注入键传递。
- boolean props 显式 `default: undefined` 绕过 Vue Boolean casting，保证上下文回退生效。

## 源码链接

- 组件：`packages/ui/src/radio/radio.vue`、`radio-group.vue`
- 类型：`packages/ui/src/radio/types.ts`
- 样式：`packages/ui/src/radio/style/index.css`
- 示例：`packages/ui/src/radio/examples/`
