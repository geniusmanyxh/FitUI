# FitTextarea 文本域

文本域用于承载多行文本输入。FitTextarea 基于原生 `<textarea>` 语义，受控 `v-model` 回流，
内置中文输入法（IME）组合保护、字数统计、手动缩放与 autosize 自适应高度。
相对旧版 FTextarea：尺寸命名改为 sm/md/lg，状态类统一 `is-*`，新增 `label` / `status` /
`describedBy` 与 FormItem / ConfigProvider 集成；maxlength/minlength 绑定原生属性
（与旧版一致的浏览器硬限制），超长/不足（如程序化赋值）标记 `is-invalid` 并输出 `aria-invalid`。

## 安装及导入

```ts
import { FitTextarea } from '@geniusmanyxh/fit-ui/textarea'
```

子路径入口自动加载公共主题、自身及依赖组件样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitTextarea } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style'
```

## 基础用法

<DemoFrame demo="core/textarea/basic" title="基础用法" />

`v-model` 绑定字符串；`rows` 控制初始可见行数（默认 2）；`resize` 控制手动缩放方向；
`showWordLimit` 配合 `maxlength` 在右下角显示 `当前/上限` 计数。

## 自适应高度

<DemoFrame demo="core/textarea/autosize" title="autosize 自适应高度" />

`autosize` 为 true 时随内容增高；传 `{ minRows, maxRows }` 限定行数范围，
超出 maxRows 后固定高度并出现纵向滚动。expose `resizeTextarea()` 可手动重算。

## 表单集成

<DemoFrame demo="core/textarea/form" title="表单校验" />

置于 FitFormItem 内时，输入触发 `change` 校验、失焦触发 `blur` 校验
（`validateEvent=false` 可关闭）；错误提示 id 与计数 id 自动并入 `aria-describedby`。

## 实时 Props 调试

<DemoPanel
  demo="core/textarea/basic"
  :controls="[
    { key: 'size', label: '尺寸', type: 'select', default: 'md', options: [
      { label: 'sm', value: 'sm' }, { label: 'md', value: 'md' }, { label: 'lg', value: 'lg' }] },
    { key: 'disabled', label: '禁用', type: 'switch', default: false },
    { key: 'readonly', label: '只读', type: 'switch', default: false },
    { key: 'autosize', label: '自适应高度', type: 'switch', default: false },
    { key: 'resize', label: '缩放方向', type: 'select', default: 'none', options: [
      { label: 'none', value: 'none' }, { label: 'both', value: 'both' },
      { label: 'horizontal', value: 'horizontal' }, { label: 'vertical', value: 'vertical' }] },
    { key: 'status', label: '校验状态', type: 'select', default: '', options: [
      { label: '无', value: '' }, { label: 'error', value: 'error' },
      { label: 'success', value: 'success' }, { label: 'warning', value: 'warning' }] },
  ]"
/>

## Props

| 属性          | 说明                                                | 类型                                                | 默认值                               |
| ------------- | --------------------------------------------------- | --------------------------------------------------- | ------------------------------------ |
| modelValue    | 绑定值（v-model）                                   | `string`                                            | `''`                                 |
| placeholder   | 占位文本                                            | `string`                                            | —                                    |
| disabled      | 禁用（原生 disabled）                               | `boolean`                                           | `false`（可继承 FormItem）           |
| readonly      | 只读（原生 readonly，保持可聚焦）                   | `boolean`                                           | `false`                              |
| maxlength     | 最大输入长度（原生 maxlength 硬限制）               | `number`                                            | —                                    |
| minlength     | 最小输入长度（原生 minlength；不足标记 is-invalid） | `number`                                            | —                                    |
| showWordLimit | 字数统计（需 maxlength）                            | `boolean`                                           | `false`                              |
| resize        | 手动缩放方向                                        | `'none' \| 'both' \| 'horizontal' \| 'vertical'`    | `'none'`                             |
| autosize      | 自适应高度                                          | `boolean \| { minRows?: number; maxRows?: number }` | `false`                              |
| size          | 尺寸档位                                            | `'sm' \| 'md' \| 'lg'`                              | `'md'`（可继承 FormItem / 全局配置） |
| status        | 校验状态（边框着色）                                | `'error' \| 'success' \| 'warning'`                 | —（可继承 FormItem）                 |
| rows          | 初始可见行数                                        | `number`                                            | `2`                                  |
| name          | 原生 textarea name                                  | `string`                                            | —                                    |
| label         | 可访问名称（原生 textarea `aria-label`）            | `string`                                            | —                                    |
| id            | 原生 textarea id；缺省生成稳定 id（fit-textarea-N） | `string`                                            | —                                    |
| autofocus     | 自动聚焦                                            | `boolean`                                           | `false`                              |
| form          | 关联表单 id（原生 form 属性）                       | `string`                                            | —                                    |
| describedBy   | 说明元素 id（与计数/FormItem 错误 id 合并）         | `string`                                            | —                                    |
| validateEvent | 值变化/失焦时回报 FormItem 校验                     | `boolean`                                           | `true`                               |

生效值优先级：显式 props > FormItem 上下文 > FitConfigProvider（仅 size）> 组件默认。

## Events

| 事件              | 说明                                  | 回调参数              |
| ----------------- | ------------------------------------- | --------------------- |
| update:modelValue | 输入值变化（v-model；IME 组合结束后） | `(value: string)`     |
| change            | 原生 change 时触发                    | `(value: string)`     |
| focus             | 聚焦                                  | `(event: FocusEvent)` |
| blur              | 失焦                                  | `(event: FocusEvent)` |

## Slots

无。

## Exposes

| 方法             | 说明                       |
| ---------------- | -------------------------- |
| focus()          | 聚焦内部原生 textarea      |
| blur()           | 失焦内部原生 textarea      |
| select()         | 全选输入内容               |
| resizeTextarea() | 手动触发 autosize 高度重算 |

## CSS Variables

| 变量                                                           | 用途                     |
| -------------------------------------------------------------- | ------------------------ |
| `--fit-radius-md`                                              | 文本域圆角               |
| `--fit-color-bg-surface` / `--fit-color-border-control`        | 背景 / 边框              |
| `--fit-color-primary` / `-hover`                               | 聚焦边框与悬停边框       |
| `--fit-color-success` / `warning` / `danger`                   | status / is-invalid 边框 |
| `--fit-color-text-primary` / `--fit-color-text-secondary`      | 正文 / 占位与计数文字    |
| `--fit-font-size-body` / `--fit-font-size-aux`                 | 正文 / 计数字号          |
| `--fit-line-height-body` / `--fit-line-height-aux`             | 正文 / 计数行高          |
| `--fit-focus-ring-width` / `--fit-focus-ring-offset`           | 焦点环 2px / 外偏移 2px  |
| `--fit-border-width` / `--fit-space-*` / `--fit-duration-fast` | 边框、间距与过渡时长     |

组件内部变量 `--_fit-ta-*` 为实现细节，不属于公开 API。

## 无障碍

- 原生 `<textarea>` 承载语义与键盘；`label` prop 输出 `aria-label`，置于 FitFormItem 内
  可经 `for` 关联标签。
- `disabled` / `readonly` 同时输出原生属性与 `aria-disabled` / `aria-readonly="true"`。
- 超长/不足（maxlength/minlength）或 `status="error"` 标注 `aria-invalid="true"`。
- `describedBy`、字数统计 id（可见时）与 FormItem 错误提示 id 合并输出 `aria-describedby`。
- 聚焦时显示 2px 焦点环、外偏移 2px；IME 组合期间不更新 model、不触发校验，
  `compositionend` 一次性提交。

## Vue 3.6 Vapor 使用说明

- 组件为纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 不使用 `h()` / VNode / `getCurrentInstance()`；表单/全局上下文经 `hasInjectionContext()`
  守卫的类型安全 Symbol 注入键传递。
- 稳定 id 由模块级计数器生成（禁实例 UID）；autosize 高度经响应式 style 与 DOM 同步落值，
  行高解析失败时回退 20px。

## 源码链接

- 组件：`packages/ui/src/textarea/textarea.vue`
- 类型：`packages/ui/src/textarea/types.ts`
- 样式：`packages/ui/src/textarea/style/index.css`
- 示例：`packages/ui/src/textarea/examples/`
