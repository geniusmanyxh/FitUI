# FitInput 输入框

输入框用于承载单行文本输入。FitInput 基于原生 `<input>` 语义，受控 `v-model` 回流，
内置中文输入法（IME）组合保护、清空按钮、密码明文切换、字数统计、格式化/解析与前后缀拼接。
相对旧版 FInput：`type="textarea"` 移除（改用 FitTextarea），`invalid` 改为 `status`，
`describedby` 改为 `describedBy`，图标 props 改为 `FitIconData` 数据（ADR-004 禁字符串图标名）。

## 安装及导入

```ts
import { FitInput } from '@geniusmanyxh/fit-ui/input'
```

子路径入口自动加载公共主题、自身及依赖组件样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitInput } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style'
```

## 基础用法

<DemoFrame demo="core/input/basic" title="基础用法" />

`v-model` 绑定字符串；`size` 提供 sm/md/lg 三档；`disabled` 走原生属性，
`readonly` 阻断编辑但保持可聚焦。

## 清空、密码与字数统计

<DemoFrame demo="core/input/features" title="功能特性" />

- `clearable`：有值且悬停/聚焦时显示清空按钮，点击后清空并聚焦输入框。
- `showPassword`：按密码类型渲染，点击切换明文/密文。
- `showWordLimit`：配合 `maxlength` 显示 `当前 / 上限` 计数（仅 text 类型且非禁用/只读）。
- `prefixIcon` / `suffixIcon` 接收 `FitIconData`；`prefix` / `suffix` 插槽优先。
- `prepend` / `append` 插槽渲染前后置拼接段。
- `formatter` / `parser`：展示格式化与输入解析（如千分位金额）。

## 表单集成

<DemoFrame demo="core/input/form" title="表单校验" />

置于 FitFormItem 内时，输入/清空触发 `change` 校验、失焦触发 `blur` 校验
（`validateEvent=false` 可关闭）；错误状态经上下文传导为 `status="error"`，
错误提示 id 自动并入 `aria-describedby`。

## 实时 Props 调试

<DemoPanel
  demo="core/input/basic"
  :controls="[
    { key: 'size', label: '尺寸', type: 'select', default: 'md', options: [
      { label: 'sm', value: 'sm' }, { label: 'md', value: 'md' }, { label: 'lg', value: 'lg' }] },
    { key: 'disabled', label: '禁用', type: 'switch', default: false },
    { key: 'readonly', label: '只读', type: 'switch', default: false },
    { key: 'clearable', label: '可清空', type: 'switch', default: false },
    { key: 'showPassword', label: '密码切换', type: 'switch', default: false },
    { key: 'status', label: '校验状态', type: 'select', default: '', options: [
      { label: '无', value: '' }, { label: 'error', value: 'error' },
      { label: 'success', value: 'success' }, { label: 'warning', value: 'warning' }] },
  ]"
/>

## Props

| 属性          | 说明                                            | 类型                                                                        | 默认值                               |
| ------------- | ----------------------------------------------- | --------------------------------------------------------------------------- | ------------------------------------ |
| modelValue    | 绑定值（v-model）                               | `string`                                                                    | `''`                                 |
| type          | 原生类型（不含 textarea，改用 FitTextarea）     | `'text' \| 'password' \| 'number' \| 'email' \| 'url' \| 'tel' \| 'search'` | `'text'`                             |
| size          | 尺寸档位                                        | `'sm' \| 'md' \| 'lg'`                                                      | `'md'`（可继承 FormItem / 全局配置） |
| status        | 校验状态（边框着色，替代旧版 invalid）          | `'error' \| 'success' \| 'warning'`                                         | —（可继承 FormItem）                 |
| disabled      | 禁用（原生 disabled）                           | `boolean`                                                                   | `false`（可继承 FormItem）           |
| readonly      | 只读（原生 readonly，保持可聚焦）               | `boolean`                                                                   | `false`                              |
| clearable     | 可清空：有值且悬停/聚焦时显示清空按钮           | `boolean`                                                                   | `false`                              |
| showPassword  | 密码明文切换按钮                                | `boolean`                                                                   | `false`                              |
| placeholder   | 占位文本                                        | `string`                                                                    | —                                    |
| maxlength     | 最大输入长度（原生 maxlength）                  | `number \| string`                                                          | —                                    |
| minlength     | 最小输入长度（原生 minlength）                  | `number \| string`                                                          | —                                    |
| showWordLimit | 字数统计（需 maxlength，仅 text 且非禁用/只读） | `boolean`                                                                   | `false`                              |
| required      | 必填语义（`aria-required`）                     | `boolean`                                                                   | `false`                              |
| describedBy   | 说明元素 id（与 FormItem 错误 id 合并）         | `string`                                                                    | —                                    |
| id            | 原生 input id；缺省生成稳定 id（fit-input-N）   | `string`                                                                    | —                                    |
| label         | 可访问名称（原生 input `aria-label`）           | `string`                                                                    | —                                    |
| tabindex      | 原生 tabindex                                   | `number \| string`                                                          | —                                    |
| autofocus     | 自动聚焦                                        | `boolean`                                                                   | `false`                              |
| formatter     | 显示格式化：model → 展示值                      | `(value: string) => string`                                                 | —                                    |
| parser        | 输入解析：展示值 → model（先于 emit）           | `(value: string) => string`                                                 | —                                    |
| prefixIcon    | 首图标数据（prefix 插槽优先）                   | `FitIconData`                                                               | —                                    |
| suffixIcon    | 尾图标数据（suffix 插槽优先）                   | `FitIconData`                                                               | —                                    |
| name          | 原生 input name                                 | `string`                                                                    | —                                    |
| validateEvent | 值变化/失焦时回报 FormItem 校验                 | `boolean`                                                                   | `true`                               |
| inputStyle    | 原生 input 行内样式                             | `Record<string, string>`                                                    | —                                    |

生效值优先级：显式 props > FormItem 上下文 > FitConfigProvider（仅 size）> 组件默认。

## Events

| 事件              | 说明                                  | 回调参数                 |
| ----------------- | ------------------------------------- | ------------------------ |
| update:modelValue | 输入值变化（v-model；IME 组合结束后） | `(value: string)`        |
| input             | 输入时触发（IME 组合期间不触发）      | `(value: string)`        |
| change            | 原生 change / 清空时触发              | `(value: string)`        |
| focus             | 聚焦                                  | `(event: FocusEvent)`    |
| blur              | 失焦                                  | `(event: FocusEvent)`    |
| clear             | 点击清空按钮                          | —                        |
| keydown           | 键盘按下透传                          | `(event: KeyboardEvent)` |

## Slots

| 插槽    | 说明                              |
| ------- | --------------------------------- |
| prefix  | 输入框内首部（优先于 prefixIcon） |
| suffix  | 输入框内尾部（优先于 suffixIcon） |
| prepend | 输入框前置拼接段                  |
| append  | 输入框后置拼接段                  |

## Exposes

| 方法     | 说明                                 |
| -------- | ------------------------------------ |
| focus()  | 聚焦内部原生 input                   |
| blur()   | 失焦内部原生 input                   |
| select() | 全选输入内容                         |
| clear()  | 清空值并发出 input/change/clear 事件 |

## CSS Variables

| 变量                                                           | 用途                      |
| -------------------------------------------------------------- | ------------------------- |
| `--fit-control-height-sm` / `-md` / `-lg`                      | 三档控件高度              |
| `--fit-radius-md`                                              | 输入框圆角                |
| `--fit-color-bg-surface` / `--fit-color-border-control`        | 背景 / 边框               |
| `--fit-color-primary` / `-hover`                               | 聚焦边框与悬停边框        |
| `--fit-color-success` / `warning` / `danger`                   | status 边框着色           |
| `--fit-color-text-primary` / `--fit-color-text-secondary`      | 正文 / 占位与辅助文字     |
| `--fit-color-bg-page`                                          | prepend/append 拼接段背景 |
| `--fit-font-size-body` / `--fit-font-size-aux`                 | 正文 / 计数字号           |
| `--fit-icon-size-16`                                           | 前后缀图标尺寸            |
| `--fit-focus-ring-width` / `--fit-focus-ring-offset`           | 焦点环 2px / 外偏移 2px   |
| `--fit-border-width` / `--fit-space-*` / `--fit-duration-fast` | 边框、间距与过渡时长      |

组件内部变量 `--_fit-input-*` 为实现细节，不属于公开 API。

## 无障碍

- 原生 `<input>` 承载语义与键盘；`label` prop 输出 `aria-label`，置于 FitFormItem 内可经
  `for` 关联标签。
- `required` 标注 `aria-required="true"`；`status="error"` 标注 `aria-invalid="true"`。
- `describedBy` 与 FormItem 错误提示 id 合并输出 `aria-describedby`。
- 清空/密码按钮为原生 `<button type="button">`，`aria-label` 取语言字典（zh-CN「清空」「显示密码」
  「隐藏密码」/ en-US `Clear` / `Show password` / `Hide password`），`tabindex="-1"` 不进入 Tab 序列，
  `mousedown` 阻止默认行为保持输入焦点。
- 聚焦时 wrapper 显示 2px 焦点环、外偏移 2px；装饰性 SVG `aria-hidden`。
- IME 组合期间不更新 model、不触发校验，`compositionend` 一次性提交。

## Vue 3.6 Vapor 使用说明

- 组件为纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 不使用 `h()` / VNode / `getCurrentInstance()`；表单/全局上下文经 `hasInjectionContext()`
  守卫的类型安全 Symbol 注入键传递。
- 稳定 id 由模块级计数器生成（禁实例 UID）；boolean props 显式 `default: undefined`
  绕过 Vue Boolean casting，保证上下文回退生效。

## 源码链接

- 组件：`packages/ui/src/input/input.vue`
- 类型：`packages/ui/src/input/types.ts`
- 样式：`packages/ui/src/input/style/index.css`
- 示例：`packages/ui/src/input/examples/`
