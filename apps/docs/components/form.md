# FitForm 表单

表单用于收集、校验与重置一组控件的值。FitForm 经类型安全的 Symbol 注入键向
FitFormItem 及内部控件传递 model / rules / size / disabled 上下文；FitFormItem
承载标签、必填星号与错误提示，支持同步与异步校验，并防止过期异步结果覆盖最新输入。

## 安装及导入

```ts
import { FitForm, FitFormItem } from '@geniusmanyxh/fit-ui/form'
import type { FitFormRule } from '@geniusmanyxh/fit-ui'
```

子路径入口自动加载公共主题、自身及依赖组件样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitForm, FitFormItem } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style'
```

## 基础用法

<DemoFrame demo="core/form/basic" title="基础用法" />

`model` 为表单数据对象，FitFormItem 的 `prop` 对应其中的键。
`labelPosition`（right/left/top）、`labelWidth`、`labelSuffix`、`inline` 控制布局；
`disabled` / `size` 经上下文传导到内部的 FitCheckbox / FitRadio / FitSwitch 等控件。

## 同步校验

<DemoFrame demo="core/form/validate" title="规则校验" />

`rules` 按字段 prop 配置规则数组；控件值变化时经 FormItem 上下文自动触发
`trigger: 'change'` 的规则，也可在控件 `@change` 中手动调用 `itemRef.validate('change')`。
经表单 ref 调用 `validate()` 全量校验，`clearValidate()` 清除错误提示。

内置规则字段：`required` / `message` / `trigger` / `min` / `max` / `len` / `pattern` /
`type` / `validator`。`min` / `max` 对数值型为数值界限，对 string/array 为长度界限。
未显式设置 `message` 时，内置规则与 `validator` 默认失败文案取当前语言字典
（`FitConfigProvider` 的 `locale`）；切换语言时内置错误响应式重算，显式 `message` 与
自定义 validator 返回的错误文案保持原文。`validateRule(rule, value, messages?)` 可传入自定义字典。

## 异步校验

<DemoFrame demo="core/form/async-validate" title="异步 validator 与防过期" />

`validator` 支持 callback、返回 boolean 或返回 Promise（reject / resolve false /
callback(Error) 均判失败）。每个字段维护校验序号：异步等待期间输入再次变化并触发
新校验时，过期结果被丢弃，不会覆盖最新输入的校验状态。

## 重置

<DemoFrame demo="core/form/reset" title="resetFields 恢复初始值" />

`resetFields()` 将各字段恢复为 FormItem **注册时的初始值快照**（structuredClone 深拷贝）
并清除校验状态——注意与旧版"删除 model 键"行为的差异（破坏性变更，见迁移说明）。
`clearValidate(props?)` 仅清除错误提示，不改动值。

## Props

### FitForm

| 属性                 | 说明                                    | 类型                                           | 默认值                              |
| -------------------- | --------------------------------------- | ---------------------------------------------- | ----------------------------------- |
| model                | 表单数据对象（键与 FormItem prop 对应） | `Record<string, unknown>`                      | —                                   |
| rules                | 校验规则表（键为字段 prop）             | `Record<string, FitFormRule \| FitFormRule[]>` | —                                   |
| labelPosition        | 标签位置                                | `'right' \| 'left' \| 'top'`                   | `'right'`                           |
| labelWidth           | 标签宽度（CSS 长度，如 '120px'）        | `string`                                       | —                                   |
| labelSuffix          | 标签后缀（如 ':'）                      | `string`                                       | —                                   |
| inline               | 行内表单：表单项横向排列                | `boolean`                                      | `false`                             |
| disabled             | 整表禁用（经上下文传导到内部控件）      | `boolean`                                      | `false`                             |
| size                 | 内部控件默认尺寸                        | `'sm' \| 'md' \| 'lg'`                         | 继承 FitConfigProvider，缺省 `'md'` |
| hideRequiredAsterisk | 隐藏必填星号                            | `boolean`                                      | `false`                             |
| showMessage          | 是否显示校验错误提示                    | `boolean`                                      | `true`                              |

### FitFormItem

| 属性        | 说明                                           | 类型                           | 默认值 |
| ----------- | ---------------------------------------------- | ------------------------------ | ------ |
| label       | 标签文本（label 插槽优先）                     | `string`                       | —      |
| labelWidth  | 标签宽度，覆盖 Form 的 labelWidth              | `string`                       | —      |
| prop        | 字段键：对应 Form model 的键，注册校验 / 重置  | `string`                       | —      |
| required    | 显式必填；缺省由规则的 required 推导           | `boolean`                      | —      |
| rules       | 项级规则，与 Form rules[prop] 合并（项级在前） | `FitFormRule \| FitFormRule[]` | —      |
| error       | 外部错误文案：设置后覆盖内部校验结果           | `string`                       | —      |
| size        | 内部控件尺寸，覆盖 Form size                   | `'sm' \| 'md' \| 'lg'`         | —      |
| for         | label 的 for（指向控件 id）；缺省不渲染 for    | `string`                       | —      |
| labelSuffix | 标签后缀，覆盖 Form labelSuffix                | `string`                       | —      |
| showMessage | 是否显示错误提示，覆盖 Form showMessage        | `boolean`                      | —      |

### FitFormRule

| 字段      | 说明                                               | 类型                                                                                                                                     |
| --------- | -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| required  | 必填：undefined / null / ''（数组为空）视为未填    | `boolean`                                                                                                                                |
| message   | 校验失败提示文案（缺省用语言字典内置文案）         | `string`                                                                                                                                 |
| trigger   | 触发时机；缺省在任意触发下都执行                   | `'change' \| 'blur' \| ('change' \| 'blur')[]`                                                                                           |
| min / max | 数值型为数值界限；string / array 为长度界限        | `number`                                                                                                                                 |
| len       | string / array 的精确长度                          | `number`                                                                                                                                 |
| pattern   | 正则校验（对字符串值匹配）                         | `RegExp`                                                                                                                                 |
| type      | 内置类型校验                                       | `'string' \| 'number' \| 'boolean' \| 'integer' \| 'float' \| 'array' \| 'object' \| 'date' \| 'url' \| 'email' \| 'regexp' \| 'method'` |
| validator | 自定义校验：callback / 返回 boolean / 返回 Promise | `(rule, value, callback) => void \| boolean \| Promise<void \| boolean>`                                                                 |

`validateRule` 纯函数与 `FORM_CONTEXT_KEY` / `FORM_ITEM_CONTEXT_KEY` 注入键随包公开导出。

## Events

| 事件     | 说明                            | 回调参数                                               |
| -------- | ------------------------------- | ------------------------------------------------------ |
| validate | `validate()` 全量校验完成后触发 | `(ok: boolean, invalidFields: Record<string, string>)` |

FitFormItem：无。

## Slots

### FitForm

| 插槽    | 说明       |
| ------- | ---------- |
| default | 表单项内容 |

### FitFormItem

| 插槽    | 说明                                   |
| ------- | -------------------------------------- |
| default | 控件内容                               |
| label   | 自定义标签                             |
| error   | 自定义错误提示（作用域参数 `message`） |

## Exposes

### FitForm

| 方法                  | 说明                                                          |
| --------------------- | ------------------------------------------------------------- |
| validate()            | 全量校验，返回 `Promise<boolean>`，并发出 validate 事件       |
| validateField(props)  | 校验指定字段（`string \| string[]`），返回 `Promise<boolean>` |
| clearValidate(props?) | 清除错误提示；缺省清除全部字段                                |
| resetFields()         | 各字段恢复注册时初始值快照并清除校验状态                      |

### FitFormItem

| 方法               | 说明                                        |
| ------------------ | ------------------------------------------- |
| validate(trigger?) | 按触发时机校验本项，返回 `Promise<boolean>` |
| resetField()       | 恢复本项初始值快照并清除校验状态            |
| clearValidate()    | 清除本项错误提示                            |

## CSS Variables

| 变量                                      | 用途                    |
| ----------------------------------------- | ----------------------- |
| `--fit-color-danger`                      | 必填星号 / 错误提示文字 |
| `--fit-color-text-primary` / `-secondary` | 标签文字 / 辅助文字     |
| `--fit-control-height-sm` / `-md` / `-lg` | 标签行高对齐控件档位    |
| `--fit-font-size-body` / `-aux`           | 标签 / 错误提示字号     |
| `--fit-space-4` / `-12` / `-16`           | 项间距与标签间距        |

组件内部变量 `--_fit-form-*` 为实现细节，不属于公开 API。

## 无障碍

- 错误提示为 `<p role="alert">`，出现即被读屏播报；仅在存在错误时经唯一 id 由控件的
  `aria-describedby` 关联，无错误时不残留悬空引用。
- 必填星号 `aria-hidden`，必填语义由控件原生 `required` / 规则承载。
- label 的 `for` 仅在显式传入 `for` prop 时渲染，避免误关联到非标签化控件。
- 表单根 `<form novalidate>` 关闭浏览器原生气泡校验，统一走组件校验与可访问错误提示。

## Vue 3.6 Vapor 使用说明

- 组件为纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 表单上下文为独立类型安全 Symbol 注入键（`FORM_CONTEXT_KEY` / `FORM_ITEM_CONTEXT_KEY`），
  经 `hasInjectionContext()` 守卫注入，不使用 `getCurrentInstance()`，也不依赖公共 composables 包。
- 防过期异步校验以字段级序号实现：await 后序号不符的结果直接丢弃（有专门单测覆盖）。

## 源码链接

- 组件：`packages/ui/src/form/form.vue`、`form-item.vue`
- 类型：`packages/ui/src/form/types.ts`
- 校验引擎：`packages/ui/src/form/validate.ts`
- 上下文：`packages/ui/src/form/context.ts`
- 样式：`packages/ui/src/form/style/index.css`
- 示例：`packages/ui/src/form/examples/`
