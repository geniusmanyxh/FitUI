# FitInputNumber 数字输入框

数字输入框用于承载数值输入。FitInputNumber 以文本输入承载键盘输入（非空值
`role="spinbutton"`，空值降级 `role="textbox"`），
两侧（或右侧竖排）步进按钮与 ArrowUp/ArrowDown 键盘步进；提交时按 min/max 截断、
严格步进取整与精度四舍五入。相对旧版 FInputNumber：`change` 仅在值实际变化时触发且
`oldValue` 修正为真实旧值；`controlsPosition="right"` 渲染上下双按钮（旧版仅渲染增加按钮）。

## 安装及导入

```ts
import { FitInputNumber } from '@geniusmanyxh/fit-ui/input-number'
```

子路径入口自动加载公共主题、自身及依赖组件样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitInputNumber } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style'
```

## 基础用法

<DemoFrame demo="core/input-number/basic" title="基础用法" />

`v-model` 绑定 `number | null`（null 表示空值）。输入过程中不截断、不提交，
失焦（blur）一次性提交：非法输入回退 min（有限时）否则 0；清空按 `valueOnClear`
解析（null / 具体数值 / 'min' / 'max'）。`controls=false` 隐藏步进按钮，
`controlsPosition="right"` 右侧竖排（上加下减）。

## 表单集成

<DemoFrame demo="core/input-number/form" title="表单校验" />

置于 FitFormItem 内时，值变化触发 `change` 校验、失焦触发 `blur` 校验
（`validateEvent=false` 可关闭）；`valueOnClear="min"` 可让清空后仍满足必填规则。

## 实时 Props 调试

<DemoPanel
  demo="core/input-number/basic"
  :controls="[
    { key: 'size', label: '尺寸', type: 'select', default: 'md', options: [
      { label: 'sm', value: 'sm' }, { label: 'md', value: 'md' }, { label: 'lg', value: 'lg' }] },
    { key: 'disabled', label: '禁用', type: 'switch', default: false },
    { key: 'readonly', label: '只读', type: 'switch', default: false },
    { key: 'controls', label: '步进按钮', type: 'switch', default: true },
    { key: 'stepStrictly', label: '严格步进', type: 'switch', default: false },
    { key: 'status', label: '校验状态', type: 'select', default: '', options: [
      { label: '无', value: '' }, { label: 'error', value: 'error' },
      { label: 'success', value: 'success' }, { label: 'warning', value: 'warning' }] },
  ]"
/>

## Props

| 属性             | 说明                                                 | 类型                                | 默认值                               |
| ---------------- | ---------------------------------------------------- | ----------------------------------- | ------------------------------------ |
| modelValue       | 绑定值（v-model）；null 表示空值                     | `number \| null`                    | —                                    |
| min              | 下限                                                 | `number`                            | `-Infinity`                          |
| max              | 上限                                                 | `number`                            | `Infinity`                           |
| step             | 步长                                                 | `number`                            | `1`                                  |
| stepStrictly     | 严格步进：提交值取整到 step 的倍数                   | `boolean`                           | `false`                              |
| precision        | 小数精度：提交值四舍五入，输入中超位小数即时截断     | `number`                            | —                                    |
| size             | 尺寸档位                                             | `'sm' \| 'md' \| 'lg'`              | `'md'`（可继承 FormItem / 全局配置） |
| status           | 校验状态（边框着色）                                 | `'error' \| 'success' \| 'warning'` | —（可继承 FormItem）                 |
| disabled         | 禁用（原生 disabled + 步进按钮禁用）                 | `boolean`                           | `false`（可继承 FormItem）           |
| readonly         | 只读（阻断输入提交与步进，保持可聚焦）               | `boolean`                           | `false`                              |
| controls         | 显示步进按钮                                         | `boolean`                           | `true`                               |
| controlsPosition | 按钮位置：'right' 右侧竖排（上加下减）；缺省左右两侧 | `'right'`                           | —                                    |
| name             | 原生 input name                                      | `string`                            | —                                    |
| label            | 可访问名称（原生 input `aria-label`）                | `string`                            | —                                    |
| placeholder      | 占位文本                                             | `string`                            | —                                    |
| id               | 原生 input id；缺省生成稳定 id（fit-input-number-N） | `string`                            | —                                    |
| validateEvent    | 值变化/失焦时回报 FormItem 校验                      | `boolean`                           | `true`                               |
| valueOnClear     | 清空提交值                                           | `number \| null \| 'min' \| 'max'`  | `null`                               |

生效值优先级：显式 props > FormItem 上下文 > FitConfigProvider（仅 size）> 组件默认。

## Events

| 事件              | 说明                                       | 回调参数                                            |
| ----------------- | ------------------------------------------ | --------------------------------------------------- |
| update:modelValue | 提交值变化（v-model）                      | `(value: number \| null)`                           |
| change            | 仅值实际变化时触发（含清空），携带真实旧值 | `(value: number \| null, oldValue: number \| null)` |
| focus             | 聚焦                                       | `(event: FocusEvent)`                               |
| blur              | 失焦                                       | `(event: FocusEvent)`                               |

## Slots

无。

## Exposes

| 方法    | 说明               |
| ------- | ------------------ |
| focus() | 聚焦内部原生 input |
| blur()  | 失焦内部原生 input |

## CSS Variables

| 变量                                                           | 用途                    |
| -------------------------------------------------------------- | ----------------------- |
| `--fit-control-height-sm` / `-md` / `-lg`                      | 三档控件高度与按钮宽度  |
| `--fit-radius-md`                                              | 控件圆角                |
| `--fit-color-bg-surface` / `--fit-color-bg-page`               | 输入区 / 步进按钮背景   |
| `--fit-color-border-control`                                   | 边框                    |
| `--fit-color-primary`                                          | 按钮悬停与焦点环        |
| `--fit-color-success` / `warning` / `danger`                   | status 边框着色         |
| `--fit-color-text-primary` / `--fit-color-text-secondary`      | 数值 / 按钮与占位文字   |
| `--fit-font-size-body` / `--fit-font-size-aux`                 | 数值字号（随尺寸档位）  |
| `--fit-icon-size-14`                                           | 加减号图标尺寸          |
| `--fit-space-24`                                               | 右侧竖排按钮列宽        |
| `--fit-focus-ring-width` / `--fit-focus-ring-offset`           | 焦点环 2px / 外偏移 2px |
| `--fit-border-width` / `--fit-space-*` / `--fit-duration-fast` | 边框、间距与过渡时长    |

组件内部变量 `--_fit-in-*` 为实现细节，不属于公开 API。

## 无障碍

- 输入框 `inputmode="decimal"`；非空值 `role="spinbutton"`，有限 min/max 输出
  `aria-valuemin` / `aria-valuemax`，当前值输出 `aria-valuenow`。空值（null）降级
  `role="textbox"` 并省略上述 value 属性（spinbutton 必需 `aria-valuenow`，
  textbox 不允许 value 系列 aria 属性）。
- `label` prop 输出 `aria-label`；`status="error"` 标注 `aria-invalid="true"`；
  FormItem 错误提示 id 经 `aria-describedby` 关联。
- ArrowUp / ArrowDown 键盘步进（阻止页面滚动）；步进按钮 `tabindex="-1"`
  不进入 Tab 序列，`aria-label` 取语言字典（zh-CN「增加」「减少」/ en-US `Increase` / `Decrease`），
  到达边界即原生 disabled。
- 聚焦时控件整体显示 2px 焦点环、外偏移 2px；装饰性 SVG `aria-hidden`。

## Vue 3.6 Vapor 使用说明

- 组件为纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 不使用 `h()` / VNode / `getCurrentInstance()`；表单/全局上下文经 `hasInjectionContext()`
  守卫的类型安全 Symbol 注入键传递。
- 稳定 id 由模块级计数器生成（禁实例 UID）；显式 `userInput` 状态保证输入中
  不被外部 model 回流打断，blur 一次性提交。

## 源码链接

- 组件：`packages/ui/src/input-number/input-number.vue`
- 类型：`packages/ui/src/input-number/types.ts`
- 样式：`packages/ui/src/input-number/style/index.css`
- 示例：`packages/ui/src/input-number/examples/`
