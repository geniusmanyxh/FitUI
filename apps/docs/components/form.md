# FitForm 表单

表单用于收集、校验与重置一组控件的值。FitForm 经类型安全的 Symbol 注入键向
FitFormItem 及内部控件传递 model / rules / size / disabled / readonly 上下文；FitFormItem
承载标签、必填星号与错误提示，支持嵌套字段路径、数组字段、动态规则、多字段关联校验、
同步与异步校验（含竞态保护），并在提交校验失败时定位到首个错误字段。

## 安装及导入

```ts
import { FitForm, FitFormItem } from '@geniusmanyxh/fit-ui/form'
import type { FitFormRule, FitFormRuleSource } from '@geniusmanyxh/fit-ui'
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
`disabled` / `readonly` / `size` 经上下文传导到内部的 FitInput / FitCheckbox / FitRadio /
FitSwitch / FitDatePicker / FitUpload 等控件。

## 同步校验

<DemoFrame demo="core/form/validate" title="规则校验" />

`rules` 按字段 prop 配置规则数组；控件值变化时经 FormItem 上下文自动触发
`trigger: 'change'` 的规则，也可在控件 `@change` 中手动调用 `itemRef.validate('change')`。
经表单 ref 调用 `validate()` 全量校验，`clearValidate()` 清除错误提示。

内置规则字段：`required` / `message` / `trigger` / `min` / `max` / `len` / `pattern` /
`type` / `validator` / `dependencies`。`min` / `max` 对数值型为数值界限，对 string/array
为长度界限；非 required 的空数组仍会校验 `min` / `len` 长度约束。
未显式设置 `message` 时，内置规则与 `validator` 默认失败文案取当前语言字典
（`FitConfigProvider` 的 `locale`）；切换语言时内置错误响应式重算，显式 `message` 与
自定义 validator 返回的错误文案保持原文。`validateRule(rule, value, messages?, context?)`
可传入自定义字典与校验上下文。

## 嵌套字段路径

<DemoFrame demo="core/form/nested" title="嵌套字段路径" />

`prop` 支持点路径（`user.address.city`）与数组下标（`items.0.name` / `items[0].name`，
方括号写法会归一化为点分路径）；读写、校验、清除校验与重置均经路径解析。
`rules` 的键同样支持两种写法，`items[0].name` 与 `items.0.name` 可互相匹配。

**原型路径保护**：`__proto__`、`constructor`、`prototype` 路径段一律拒绝并开发期告警，
不读取也不写入 model；畸形路径（空段、非法下标等）同样拒绝并告警。

## 数组字段与动态增删

<DemoFrame demo="core/form/array" title="数组字段与动态增删" />

`items.0.name` 等子项路径可独立校验；动态增删 FormItem 时注册/注销自动同步，索引变化后
仍按当前路径校验。数组整体规则（`type: 'array'`、`min` / `max` / `len`）配置在数组字段
（如 `prop="items"`）上，与子项规则并存，`validate()` 会同时校验并汇总 `invalidFields`。

## 动态规则与条件校验

<DemoFrame demo="core/form/dynamic-rules" title="动态规则与条件校验" />

`rules` 支持函数形式 `(model) => FitFormRule | FitFormRule[]`，在校验时按当前 model 求值，
支持条件规则；响应式更新后下次校验生效，`required` 必填星号推导同步更新。项级 `rules`
同样支持函数形式。函数求值抛错时开发期告警并按空规则处理。

## 多字段关联校验

<DemoFrame demo="core/form/dependencies" title="多字段关联校验" />

`FitFormRule.validator` 第 4 参数为上下文 `{ model, prop }`（向后兼容三参数写法）；
规则支持 `dependencies?: string[]`，依赖字段值变化时自动重新校验本字段（如确认密码与密码
一致）。依赖支持嵌套路径与数组/对象深层变化，组件卸载后自动停止监听。

## 异步校验与竞态保护

<DemoFrame demo="core/form/async-validate" title="异步 validator 与防过期" />

`validator` 支持 callback、返回 boolean 或返回 Promise（reject / resolve false /
callback(Error) 均判失败）。每个字段维护校验序号：异步等待期间输入再次变化并触发
新校验时，过期结果被丢弃，不会覆盖最新输入的校验状态；并发 `validate()` 调用只采纳
最后一次结果，且不会产生未处理的 Promise 拒绝。

<DemoFrame demo="core/form/async-race" title="异步竞态保护" />

## 局部校验、清除校验与重置

<DemoFrame demo="core/form/reset" title="resetFields 恢复初始值" />

`resetFields(props?)` 将指定字段（缺省全部字段）恢复为 FormItem **注册时的初始值快照**
（structuredClone 深拷贝）并清除校验状态——注意与旧版"删除 model 键"行为的差异
（破坏性变更，见迁移说明）。`clearValidate(props?)` 仅清除错误提示，不改动值；
`validateField(props)` 仅校验指定字段（支持单字段、数组与归一化路径）。

## 提交失败定位首个错误字段

`validate()` 失败时自动滚动到首个错误 FormItem 并聚焦其内部首个可聚焦控件（禁用/隐藏控件
自动跳过）；`scrollToField(prop)` 也可直接调用，滚动并聚焦指定字段。滚动使用
`scrollIntoView({ block: 'center', inline: 'nearest' })`，在 Dialog / Drawer 等滚动容器内
同样生效。

## Dialog / Drawer 内表单联动

<DemoFrame demo="core/form/dialog-form" title="Dialog 内表单" />

<DemoFrame demo="core/form/drawer-form" title="Drawer 内表单" />

Dialog / Drawer 内表单的校验、聚焦、滚动定位与关闭后重置均正常工作；示例演示了提交失败
定位首个错误字段、成功后关闭并重置、重新打开恢复初始值。

## 只读上下文

<DemoFrame demo="core/form/readonly" title="Form readonly 上下文" />

Form 的 `readonly` 经 FormItem 上下文传导到内部带 `readonly` prop 的控件（FitInput /
FitTextarea / FitInputNumber / FitCheckbox / FitRadio / FitSwitch / FitDatePicker /
FitDateRangePicker / FitTimePicker / FitUpload 等）；FormItem 的 `readonly` 可覆盖 Form
设置，控件显式传入 `readonly` 时优先于上下文。树形选择（B08）待建时接入。

## Props

### FitForm

| 属性                 | 说明                                    | 类型                                | 默认值                              |
| -------------------- | --------------------------------------- | ----------------------------------- | ----------------------------------- |
| model                | 表单数据对象（键与 FormItem prop 对应） | `Record<string, unknown>`           | —                                   |
| rules                | 校验规则表（键为字段 prop）             | `Record<string, FitFormRuleSource>` | —                                   |
| labelPosition        | 标签位置                                | `'right' \| 'left' \| 'top'`        | `'right'`                           |
| labelWidth           | 标签宽度（CSS 长度，如 '120px'）        | `string`                            | —                                   |
| labelSuffix          | 标签后缀（如 ':'）                      | `string`                            | —                                   |
| inline               | 行内表单：表单项横向排列                | `boolean`                           | `false`                             |
| disabled             | 整表禁用（经上下文传导到内部控件）      | `boolean`                           | `false`                             |
| readonly             | 整表只读（经上下文传导到内部控件）      | `boolean`                           | `false`                             |
| size                 | 内部控件默认尺寸                        | `'sm' \| 'md' \| 'lg'`              | 继承 FitConfigProvider，缺省 `'md'` |
| hideRequiredAsterisk | 隐藏必填星号                            | `boolean`                           | `false`                             |
| showMessage          | 是否显示校验错误提示                    | `boolean`                           | `true`                              |

### FitFormItem

| 属性        | 说明                                            | 类型                   | 默认值 |
| ----------- | ----------------------------------------------- | ---------------------- | ------ |
| label       | 标签文本（label 插槽优先）                      | `string`               | —      |
| labelWidth  | 标签宽度，覆盖 Form 的 labelWidth               | `string`               | —      |
| prop        | 字段路径：对应 Form model 的键，注册校验 / 重置 | `string`               | —      |
| required    | 显式必填；缺省由规则的 required 推导            | `boolean`              | —      |
| rules       | 项级规则，与 Form rules[prop] 合并（项级在前）  | `FitFormRuleSource`    | —      |
| error       | 外部错误文案：设置后覆盖内部校验结果            | `string`               | —      |
| size        | 内部控件尺寸，覆盖 Form size                    | `'sm' \| 'md' \| 'lg'` | —      |
| readonly    | 项级只读，覆盖 Form readonly                    | `boolean`              | —      |
| for         | label 的 for（指向控件 id）；缺省不渲染 for     | `string`               | —      |
| labelSuffix | 标签后缀，覆盖 Form labelSuffix                 | `string`               | —      |
| showMessage | 是否显示错误提示，覆盖 Form showMessage         | `boolean`              | —      |

### FitFormRule

| 字段         | 说明                                               | 类型                                                                                                                                     |
| ------------ | -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| required     | 必填：undefined / null / ''（数组为空）视为未填    | `boolean`                                                                                                                                |
| message      | 校验失败提示文案（缺省用语言字典内置文案）         | `string`                                                                                                                                 |
| trigger      | 触发时机；缺省在任意触发下都执行                   | `'change' \| 'blur' \| ('change' \| 'blur')[]`                                                                                           |
| min / max    | 数值型为数值界限；string / array 为长度界限        | `number`                                                                                                                                 |
| len          | string / array 的精确长度                          | `number`                                                                                                                                 |
| pattern      | 正则校验（对字符串值匹配）                         | `RegExp`                                                                                                                                 |
| type         | 内置类型校验                                       | `'string' \| 'number' \| 'boolean' \| 'integer' \| 'float' \| 'array' \| 'object' \| 'date' \| 'url' \| 'email' \| 'regexp' \| 'method'` |
| dependencies | 依赖字段路径列表：依赖字段值变化时自动重校验本字段 | `string[]`                                                                                                                               |
| validator    | 自定义校验：callback / 返回 boolean / 返回 Promise | `(rule, value, callback, context) => void \| boolean \| Promise<void \| boolean>`                                                        |

`FitFormRuleSource = FitFormRule | FitFormRule[] | ((model: Record<string, unknown>) => FitFormRule | FitFormRule[])`；
`FitFormRuleContext = { model: Record<string, unknown>; prop: string }`（validator 第 4 参数）。
`validateRule` 纯函数与 `FORM_CONTEXT_KEY` / `FORM_ITEM_CONTEXT_KEY` 注入键随 `@geniusmanyxh/fit-ui/form` 子路径公开导出。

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

| 方法                  | 说明                                                                            |
| --------------------- | ------------------------------------------------------------------------------- |
| validate()            | 全量校验，返回 `Promise<boolean>`，并发出 validate 事件；失败时定位首个错误字段 |
| validateField(props)  | 校验指定字段（`string \| string[]`，支持归一化路径），返回 `Promise<boolean>`   |
| clearValidate(props?) | 清除错误提示；缺省清除全部字段                                                  |
| resetFields(props?)   | 指定字段（缺省全部）恢复注册时初始值快照并清除校验状态                          |
| scrollToField(prop)   | 滚动到指定字段 FormItem 并聚焦其内部首个可聚焦控件                              |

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
- 提交校验失败自动聚焦首个错误控件；只读态经控件原生 `readonly` / `aria-readonly`（按控件语义）与 `is-readonly` 样式传达。

## Vue 3.6 Vapor 使用说明

- 组件为纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 表单上下文为独立类型安全 Symbol 注入键（`FORM_CONTEXT_KEY` / `FORM_ITEM_CONTEXT_KEY`），
  经 `hasInjectionContext()` 守卫注入，不使用 `getCurrentInstance()`，也不依赖公共 composables 包。
- 防过期异步校验以字段级序号实现：await 后序号不符的结果直接丢弃（有专门单测覆盖）。
- 嵌套路径解析仅读取自有属性，拒绝 `__proto__` / `constructor` / `prototype` 路径段；
  依赖字段监听与动态规则求值随组件卸载自动清理。

## 源码链接

- 组件：`packages/ui/src/form/form.vue`、`form-item.vue`
- 类型：`packages/ui/src/form/types.ts`
- 校验引擎：`packages/ui/src/form/validate.ts`
- 路径解析：`packages/ui/src/form/path.ts`
- 上下文：`packages/ui/src/form/context.ts`
- 样式：`packages/ui/src/form/style/index.css`
- 示例：`packages/ui/src/form/examples/`
