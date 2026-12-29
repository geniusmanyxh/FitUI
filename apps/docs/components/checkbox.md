# FitCheckbox 复选框

复选框用于在一组选项中进行多选，或独立承载一个布尔开关值。FitCheckbox 基于原生
`<input type="checkbox">` 语义 + 自定义视觉，支持半选（indeterminate）、只读、边框样式与
自定义选中值；FitCheckboxGroup 承载数组 model，并提供 min/max 选中数量约束与上下文默认值。

## 安装及导入

```ts
import { FitCheckbox, FitCheckboxGroup } from '@geniusmanyxh/fit-ui/checkbox'
```

子路径入口自动加载公共主题、自身及依赖组件样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitCheckbox, FitCheckboxGroup } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style'
```

## 基础用法

<DemoFrame demo="core/checkbox/basic" title="基础用法" />

独立使用时 `v-model` 绑定 boolean；`trueValue` / `falseValue` 可自定义选中/未选中承载值。
`border` 为整个选项加边框；`disabled` 走原生属性，`readonly` 阻断切换但保持可聚焦。

## 复选框组

<DemoFrame demo="core/checkbox/group" title="复选框组与数量约束" />

FitCheckboxGroup 的 `v-model` 为数组，子项以 `value`（缺省回退 `label`）作为标识值。
`min` / `max` 约束选中数量：达到下限后取消勾选不生效，达到上限后新增勾选不生效。
组的 `size` / `disabled` 作为子项默认值，子项显式 props 优先。

## 半选与全选

<DemoFrame demo="core/checkbox/indeterminate" title="indeterminate 全选模式" />

`indeterminate` 显示横杠并标注 `aria-checked="mixed"`，常用于"全选"控制项：
全选框根据子项选中数量在 全选 / 半选 / 未选 三态间切换。

## 实时 Props 调试

<DemoPanel
  demo="core/checkbox/basic"
  :controls="[
    { key: 'size', label: '尺寸', type: 'select', default: 'md', options: [
      { label: 'sm', value: 'sm' }, { label: 'md', value: 'md' }, { label: 'lg', value: 'lg' }] },
    { key: 'disabled', label: '禁用', type: 'switch', default: false },
    { key: 'readonly', label: '只读', type: 'switch', default: false },
    { key: 'indeterminate', label: '半选', type: 'switch', default: false },
    { key: 'border', label: '边框', type: 'switch', default: false },
    { key: 'status', label: '校验状态', type: 'select', default: '', options: [
      { label: '无', value: '' }, { label: 'error', value: 'error' },
      { label: 'success', value: 'success' }, { label: 'warning', value: 'warning' }] },
  ]"
/>

## Props

### FitCheckbox

| 属性          | 说明                                       | 类型                                | 默认值                                   |
| ------------- | ------------------------------------------ | ----------------------------------- | ---------------------------------------- |
| modelValue    | 选中值（v-model）；组内由组承载数组        | `boolean \| string \| number`       | —                                        |
| value         | 组内标识值；缺省回退 label                 | `string \| number \| boolean`       | —                                        |
| label         | 标签文本（默认插槽优先）                   | `string`                            | —                                        |
| indeterminate | 半选态（横杠视觉，`aria-checked="mixed"`） | `boolean`                           | `false`                                  |
| disabled      | 禁用（原生 disabled，阻断切换）            | `boolean`                           | `false`（可继承组 / FormItem）           |
| readonly      | 只读（`aria-readonly`，阻断切换但可聚焦）  | `boolean`                           | `false`                                  |
| size          | 尺寸档位                                   | `'sm' \| 'md' \| 'lg'`              | `'md'`（可继承组 / FormItem / 全局配置） |
| status        | 校验状态（边框着色）                       | `'error' \| 'success' \| 'warning'` | —（可继承 FormItem）                     |
| border        | 边框样式：整个选项带边框                   | `boolean`                           | `false`                                  |
| trueValue     | 选中时的自定义值（设置后与其全等比较）     | `string \| number \| boolean`       | —                                        |
| falseValue    | 未选中时的自定义值                         | `string \| number \| boolean`       | `false`                                  |
| name          | 原生 input name                            | `string`                            | —                                        |

生效值优先级：显式 props > CheckboxGroup 上下文 > FormItem 上下文 > FitConfigProvider（仅 size）> 组件默认。

### FitCheckboxGroup

| 属性       | 说明                           | 类型                              | 默认值 |
| ---------- | ------------------------------ | --------------------------------- | ------ |
| modelValue | 选中值数组（v-model）          | `(string \| number \| boolean)[]` | `[]`   |
| disabled   | 整组禁用                       | `boolean`                         | —      |
| size       | 子复选框默认尺寸               | `'sm' \| 'md' \| 'lg'`            | —      |
| min        | 最少选中数（达下限取消不生效） | `number`                          | —      |
| max        | 最多选中数（达上限新增不生效） | `number`                          | —      |

## Events

| 事件              | 说明                                             | 回调参数                               |
| ----------------- | ------------------------------------------------ | -------------------------------------- |
| update:modelValue | 选中值变化（v-model）                            | `(value: boolean \| string \| number)` |
| change            | 用户切换选中态时触发（disabled/readonly 不触发） | `(value: boolean \| string \| number)` |

FitCheckboxGroup 同名事件回调参数为选中值数组 `(string | number | boolean)[]`。

## Slots

| 插槽    | 说明                          |
| ------- | ----------------------------- |
| default | 标签内容（优先于 label prop） |

FitCheckboxGroup：仅 `default`。

## Exposes

| 方法    | 说明               |
| ------- | ------------------ |
| focus() | 聚焦内部原生 input |
| blur()  | 失焦内部原生 input |

FitCheckboxGroup：无。

## CSS Variables

| 变量                                                           | 用途                           |
| -------------------------------------------------------------- | ------------------------------ |
| `--fit-control-height-sm` / `-md` / `-lg`                      | 三档行高（点击区域随尺寸放大） |
| `--fit-icon-size-14` / `-16` / `-20`                           | 勾选框尺寸（随尺寸档位）       |
| `--fit-radius-sm` / `--fit-radius-md`                          | 勾选框 / 边框圆角              |
| `--fit-color-primary` / `-hover` / `-active`                   | 选中态填充及交互态             |
| `--fit-color-on-primary`                                       | 选中态勾号颜色                 |
| `--fit-color-success` / `warning` / `danger`                   | status 边框着色                |
| `--fit-color-bg-surface` / `--fit-color-border-control`        | 未选中背景 / 边框              |
| `--fit-color-text-primary`                                     | 标签文字                       |
| `--fit-focus-ring-width` / `--fit-focus-ring-offset`           | 焦点环 2px / 外偏移 2px        |
| `--fit-border-width` / `--fit-space-*` / `--fit-duration-fast` | 边框、间距与过渡时长           |

组件内部变量 `--_fit-checkbox-*` 为实现细节，不属于公开 API。

## 无障碍

- 原生 `<input type="checkbox">` 承载语义与键盘：Space 切换、Tab 聚焦，读屏播报选中态。
- `indeterminate` 同时设置原生 `indeterminate` 属性与 `aria-checked="mixed"`。
- `disabled` 走原生属性；`readonly` 标注 `aria-readonly="true"` 并阻断切换，保持可聚焦。
- `status="error"` 标注 `aria-invalid`；置于 FitFormItem 内时错误提示经 `aria-describedby` 关联。
- 组容器 `role="group"`，子项各自可 Tab 聚焦、Space 切换（复选框组不劫持方向键）。
- `focus-visible` 显示 2px 焦点环、外偏移 2px；装饰性勾选框 `aria-hidden`。

## Vue 3.6 Vapor 使用说明

- 组件为纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 不使用 `h()` / VNode / `getCurrentInstance()`；组 / 表单上下文经 `hasInjectionContext()`
  守卫的类型安全 Symbol 注入键传递。
- boolean props 显式 `default: undefined` 绕过 Vue Boolean casting，保证上下文回退生效。

## 源码链接

- 组件：`packages/ui/src/checkbox/checkbox.vue`、`checkbox-group.vue`
- 类型：`packages/ui/src/checkbox/types.ts`
- 样式：`packages/ui/src/checkbox/style/index.css`
- 示例：`packages/ui/src/checkbox/examples/`
