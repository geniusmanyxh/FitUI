# FitSelect 选择器

选择器用于从一组选项中选择单个或多个值。FitSelect 采用数据驱动 `options`
（label/value/disabled/children 分组），受控 `v-model` 回流，浮层经统一
`position.ts` 定位 + `nextZIndex` 层级 + teleport 主题继承，内置完整 listbox
键盘模式与中文输入法（IME）组合保护。Beta.2 增强远程搜索（`remote` + `search`）、
加载/错误状态（`loading`/`error`/`errorText` + `retry`）、`readonly`（含 Form/FormItem
只读上下文）、大列表虚拟滚动（`virtual`/`optionHeight`）、自定义插槽（`#option`/
`#selected`/`#empty`/`#error`）、已选标签缓存与多选标签折叠（`maxTagCount`）。
相对旧版 FSelect：`size` 档位改为 sm/md/lg；`remoteMethod` 由业务监听 `search`
实现；`collapseTags` 由 `maxTagCount` 替代；`allowCreate`/`reserveKeyword`/
`defaultFirstOption`/`popperClass`/`tagType` 移除；`placement` 收敛为统一
`FitPlacement`（详见迁移说明）。

## 安装及导入

```ts
import { FitSelect } from '@geniusmanyxh/fit-ui/select'
```

子路径入口自动加载公共主题、自身及依赖组件样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitSelect } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style'
```

## 基础用法

<DemoFrame demo="core/select/basic" title="基础用法" />

`v-model` 单选绑定 `string | number`；`options` 提供选项数据，
`disabled` 项不可选。`size` 提供 sm/md/lg 三档；`clearable` 有值且悬停/聚焦时
显示清空按钮；`status` 输出 error/success/warning 边框着色。

## 多选与数量上限

<DemoFrame demo="core/select/multiple" title="多选" />

`multiple` 开启多选：绑定值为数组，已选项以标签展示，点击选项切换选中且浮层
保持打开；标签关闭按钮发出 `remove-tag`。`multipleLimit` 限制可选数量
（0 不限制），达到上限后未选选项禁用、已选值不截断。

## 搜索与分组

<DemoFrame demo="core/select/filterable" title="可搜索与分组" />

`filterable` 内嵌输入框按 label 包含过滤（忽略大小写），`filterMethod`
自定义过滤；IME 组合期间不过滤不提交，`compositionend` 一次性生效。
`options` 节点带 `children` 时渲染为分组（分组标题不可选），过滤时保留
含命中子项的分组。无选项显示 `noDataText`，搜索无匹配显示 `noMatchText`。

## 远程搜索与加载/错误状态

<DemoFrame demo="core/select/remote" title="远程搜索与防抖" />

`remote` 开启远程搜索：组件渲染内嵌搜索输入框，但**不做本地过滤**；输入变化
发出 `search(query)`，IME 组合期间不发出、`compositionend` 后一次性发出；查询词
因选择/关闭被重置为空时也会发出 `search('')`。请求、取消与迟到响应判断由业务层
负责（示例以请求序号丢弃过期响应，并在 `onUnmounted` 清理防抖与请求定时器）。
`loading` 在浮层展示加载态与本地化文案（`role="status"`，浮层 `aria-busy="true"`）；
`error` 展示错误文案（`errorText` 缺省取语言字典）与重试按钮，点击发出 `retry`；
`loading` 与 `error` 同时为真时优先展示加载态。`#empty` 插槽接收 `{ query }`，
`#error` 插槽接收 `{ errorText, retry }` 可自定义错误态内容。

已选值标签缓存：`options` 被远程结果替换后，已选项仍显示缓存标签；新结果包含
同值选项时更新缓存；从未见过的值回退显示值本身（单选与多选一致）。

## 只读

<DemoFrame demo="core/select/readonly" title="只读与表单只读上下文" />

`readonly` 开启只读：组合框保持可聚焦查看（`tabindex="0"` / `aria-readonly="true"`），
点击与键盘均不可打开或修改，隐藏清空按钮与多选标签关闭按钮；`filterable` 时内嵌
输入框带原生 `readonly`。未显式传入 `readonly` 时继承 Form/FormItem 的 `readonly`
上下文（`readonlyProp ?? formItem?.readonly.value ?? false`），显式 `readonly=false`
可覆盖上下文。

## 虚拟滚动

<DemoFrame demo="core/select/virtual" title="大列表虚拟滚动" />

`virtual` 开启虚拟滚动：`optionHeight` 指定固定行高（默认 32px），仅渲染可视区 +
overscan 选项并以上下占位保持滚动高度；与单选/多选/可搜索/远程搜索/`#option` 插槽
组合均生效。键盘导航（Arrow/Home/End/Enter）跨全量选项移动 active 并自动滚动活动项
可见；虚拟选项标注 `aria-setsize` / `aria-posinset`。分组选项（`children`）暂不支持
虚拟滚动，会回退普通渲染并在开发期告警；`optionHeight` 非正数时告警并回退默认 32px。

## 自定义选项与已选项

<DemoFrame demo="core/select/custom" title="自定义插槽" />

`#option` 插槽接收 `{ option, selected, active }` 自定义每个选项内容（分组与虚拟
选项同样生效）；`#selected` 插槽接收 `{ option, value, label }` 自定义单选触发器
已选项展示与多选标签内容（`filterable` 单选关闭态显示插槽、展开态显示查询输入）。
`#empty` 与 `#error` 插槽分别自定义空态与错误态。

## 多选标签折叠

<DemoFrame demo="core/select/tags" title="标签折叠" />

`maxTagCount` 限制多选标签显示数量（0 或缺省不限制）：超出时显示前 N 个标签与
`+M` 折叠标签；折叠标签的 `title` 与可访问文本包含隐藏项数量与标签文案（如
「还有 2 项未显示：深圳、杭州」）。

## 表单集成

<DemoFrame demo="core/select/form" title="表单校验" />

置于 FitFormItem 内时，选中/清空触发 `change` 校验、失焦触发 `blur` 校验
（`validateEvent=false` 可关闭）；错误状态经上下文传导为 `status="error"`，
错误提示 id 自动并入 `aria-describedby`。`name` 渲染 hidden input 参与原生
表单提交（多选值以逗号拼接）。组合框为非原生控件，可访问名称经 `label` prop
（aria-label）提供，建议与 FormItem 的 `label` 文案一致。

## 实时 Props 调试

<DemoPanel
  demo="core/select/basic"
  :controls="[
    { key: 'size', label: '尺寸', type: 'select', default: 'md', options: [
      { label: 'sm', value: 'sm' }, { label: 'md', value: 'md' }, { label: 'lg', value: 'lg' }] },
    { key: 'disabled', label: '禁用', type: 'switch', default: false },
    { key: 'clearable', label: '可清空', type: 'switch', default: false },
    { key: 'filterable', label: '可搜索', type: 'switch', default: false },
    { key: 'multiple', label: '多选', type: 'switch', default: false },
    { key: 'status', label: '校验状态', type: 'select', default: '', options: [
      { label: '无', value: '' }, { label: 'error', value: 'error' },
      { label: 'success', value: 'success' }, { label: 'warning', value: 'warning' }] },
  ]"
/>

## Props

| 属性          | 说明                                                                | 类型                                                  | 默认值                                                           |
| ------------- | ------------------------------------------------------------------- | ----------------------------------------------------- | ---------------------------------------------------------------- |
| modelValue    | 绑定值（v-model）：单选标量、多选数组                               | `string \| number \| (string \| number)[]`            | `''`                                                             |
| options       | 选项数据（label/value/disabled/children 分组）                      | `FitSelectOption[]`                                   | `[]`                                                             |
| multiple      | 多选模式：标签展示，选中后浮层保持打开                              | `boolean`                                             | `false`                                                          |
| multipleLimit | 多选数量上限，0 不限制；超限不截断已选值                            | `number`                                              | `0`                                                              |
| placeholder   | 占位文本                                                            | `string`                                              | —（语言字典：zh-CN `'请选择'` / en-US `'Please select'`）        |
| disabled      | 禁用                                                                | `boolean`                                             | `false`（可继承 FormItem）                                       |
| readonly      | 只读：可聚焦查看、不可打开/修改、隐藏清空按钮                       | `boolean`                                             | `false`（可继承 FormItem）                                       |
| size          | 尺寸档位                                                            | `'sm' \| 'md' \| 'lg'`                                | `'md'`（可继承 FormItem / 全局配置）                             |
| status        | 校验状态（边框着色）                                                | `'error' \| 'success' \| 'warning'`                   | —（可继承 FormItem）                                             |
| clearable     | 可清空：有值且悬停/聚焦时显示清空按钮                               | `boolean`                                             | `false`                                                          |
| filterable    | 可搜索：内嵌输入框过滤（IME 组合期间不过滤）                        | `boolean`                                             | `false`                                                          |
| remote        | 远程搜索：不做本地过滤，输入变化发出 `search`（IME 组合结束后发出） | `boolean`                                             | `false`                                                          |
| filterMethod  | 自定义过滤方法                                                      | `(query: string, option: FitSelectOption) => boolean` | —（按 label 包含、忽略大小写）                                   |
| loading       | 浮层加载态（本地化文案）                                            | `boolean`                                             | `false`                                                          |
| error         | 请求错误态：显示错误文案与重试按钮                                  | `boolean`                                             | `false`                                                          |
| errorText     | 错误文案                                                            | `string`                                              | —（语言字典：zh-CN `'加载失败'` / en-US `'Failed to load'`）     |
| noDataText    | 无选项数据提示                                                      | `string`                                              | —（语言字典：zh-CN `'暂无数据'` / en-US `'No data'`）            |
| noMatchText   | 搜索无匹配提示                                                      | `string`                                              | —（语言字典：zh-CN `'无匹配数据'` / en-US `'No matching data'`） |
| virtual       | 大列表虚拟滚动：仅渲染可视区选项；分组回退普通渲染并开发期告警      | `boolean`                                             | `false`                                                          |
| optionHeight  | 虚拟滚动固定行高（px）                                              | `number`                                              | `32`                                                             |
| maxTagCount   | 多选标签最大显示数量，0 不限制；超出显示前 N 个标签 + `+M` 标签     | `number`                                              | `0`                                                              |
| placement     | 浮层弹出方位（统一 FitPlacement）                                   | `FitPlacement`                                        | `'bottom-start'`                                                 |
| teleport      | 浮层传送到 body（fixed），false 时内联 absolute                     | `boolean`                                             | `true`                                                           |
| name          | 原生表单字段名（渲染 hidden input）                                 | `string`                                              | —                                                                |
| id            | 组合框元素 id；缺省生成稳定 id（禁实例 UID）                        | `string`                                              | —                                                                |
| label         | 可访问名称（aria-label）                                            | `string`                                              | —                                                                |
| required      | 必填语义（aria-required）                                           | `boolean`                                             | `false`                                                          |
| describedBy   | 说明元素 id（与 FormItem 错误 id 合并）                             | `string`                                              | —                                                                |
| validateEvent | 值变化/失焦时回报 FormItem 校验                                     | `boolean`                                             | `true`                                                           |

生效值优先级：显式 props > FormItem 上下文 > FitConfigProvider（仅 size）> 组件默认。

## Events

| 事件              | 说明                                                           | 回调参数                                            |
| ----------------- | -------------------------------------------------------------- | --------------------------------------------------- |
| update:modelValue | 选中/移除标签/清空时触发（v-model）                            | `(value: string \| number \| (string \| number)[])` |
| change            | 绑定值变化（与 update:modelValue 同值）                        | `(value: string \| number \| (string \| number)[])` |
| visible-change    | 浮层展开/收起                                                  | `(visible: boolean)`                                |
| remove-tag        | 多选标签关闭按钮点击                                           | `(value: string \| number)`                         |
| clear             | 点击清空按钮                                                   | —                                                   |
| focus             | 聚焦                                                           | `(event: FocusEvent)`                               |
| blur              | 失焦                                                           | `(event: FocusEvent)`                               |
| search            | 远程搜索输入变化（IME 组合结束后发出；查询词重置为空时也发出） | `(query: string)`                                   |
| retry             | 错误态点击重试按钮                                             | —                                                   |

## Slots

| 插槽     | 说明                                                 | 作用域                                                                |
| -------- | ---------------------------------------------------- | --------------------------------------------------------------------- |
| option   | 自定义选项内容（分组与虚拟选项同样生效）             | `{ option: FitSelectOption; selected: boolean; active: boolean }`     |
| selected | 自定义单选触发器已选项展示 / 多选标签内容            | `{ option: FitSelectOption; value: string \| number; label: string }` |
| empty    | 自定义空态内容                                       | `{ query: string }`                                                   |
| error    | 自定义错误态内容（可调用 `retry` 触发 `retry` 事件） | `{ errorText: string; retry: () => void }`                            |

## Exposes

| 方法    | 说明                                           |
| ------- | ---------------------------------------------- |
| focus() | 聚焦组合框（filterable/remote 时为内嵌输入框） |
| blur()  | 失焦组合框                                     |
| clear() | 清空值并发出 change/clear 事件（只读时不生效） |

## CSS Variables

| 变量                                                           | 用途                       |
| -------------------------------------------------------------- | -------------------------- |
| `--fit-control-height-sm` / `-md` / `-lg`                      | 三档控件高度               |
| `--fit-radius-md` / `--fit-radius-sm`                          | 触发器/浮层圆角、选项圆角  |
| `--fit-color-bg-surface` / `--fit-color-border-control`        | 触发器背景 / 边框          |
| `--fit-color-bg-elevated` / `--fit-color-border`               | 浮层背景 / 边框            |
| `--fit-color-primary` / `-hover`                               | 聚焦边框、选中项、悬停边框 |
| `--fit-color-success` / `warning` / `danger`                   | status 边框着色 / 错误文案 |
| `--fit-color-text-primary` / `--fit-color-text-secondary`      | 正文 / 占位、分组标题      |
| `--fit-color-bg-page`                                          | 多选标签背景               |
| `--fit-font-size-body` / `--fit-font-size-aux`                 | 正文 / 标签与分组字号      |
| `--fit-icon-size-16` / `--fit-icon-size-14`                    | 箭头/清空、标签关闭图标    |
| `--fit-focus-ring-width` / `--fit-focus-ring-offset`           | 焦点环 2px / 外偏移 2px    |
| `--fit-border-width` / `--fit-space-*` / `--fit-duration-fast` | 边框、间距与过渡时长       |

组件内部变量 `--_fit-select-*` 为实现细节，不属于公开 API。

## 无障碍

- 组合框 `role="combobox"` + `aria-haspopup="listbox"` + `aria-expanded` /
  `aria-controls` / `aria-activedescendant`；filterable/remote 时语义由内嵌
  `<input aria-autocomplete="list">` 承载。
- 浮层 `role="listbox"`（多选 `aria-multiselectable`），选项 `role="option"` +
  `aria-selected` / `aria-disabled`，分组 `role="group"` + `aria-labelledby`。
- 键盘完整 listbox 模式：ArrowUp/Down 循环移动 active（跳过禁用项）、Enter
  选中、Esc 关闭、Home/End 首尾、Space 开合（非 filterable/remote）、Tab 关闭并放行焦点。
- 外部点击/Esc 关闭后焦点还原到打开前的元素；浮层 `mousedown` 阻止默认行为
  保持组合框焦点。
- `label` 输出 `aria-label`；`required`/`status="error"` 分别标注
  `aria-required`/`aria-invalid`；`describedBy` 与 FormItem 错误 id 合并输出
  `aria-describedby`；`readonly` 标注 `aria-readonly="true"`（内嵌输入框同时带原生
  `readonly`）并保持可聚焦查看。
- 加载态 `role="status"` + `aria-live="polite"`，浮层 `aria-busy="true"`；错误文案
  `role="alert"`，重试按钮为原生 `<button type="button">`（文案取语言字典）。
- 虚拟滚动选项标注 `aria-setsize` / `aria-posinset`，键盘移动 active 时自动滚动
  活动项可见；占位元素 `aria-hidden="true"`。
- 多选标签折叠的 `+M` 标签通过视觉隐藏文本与 `title` 提供隐藏项数量与标签文案。
- 清空按钮与多选标签移除按钮的可访问名称取语言字典（zh-CN「清空」/「移除 {label}」，
  en-US `Clear` / `Remove {label}`）。
- 清空/标签关闭为原生 `<button type="button">`，中文 `aria-label`
  （「清空」/「移除 {label}」），`tabindex="-1"` 不进入 Tab 序列。
- IME 组合期间不过滤不提交、不发出 `search`，`compositionend` 一次性生效。

## Vue 3.6 Vapor 使用说明

- 组件为纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 不使用 `h()` / VNode / `getCurrentInstance()`；表单/全局上下文经
  `hasInjectionContext()` 守卫的类型安全 Symbol 注入键传递。
- 稳定 id 由模块级计数器生成（禁实例 UID）；浮层经 `nextZIndex` +
  `teleportProps` + `overlay/position.ts` 统一契约，Esc/外部点击经共享栈接线。
- boolean props 显式 `default: undefined` 绕过 Vue Boolean casting，保证上下文回退生效。
- 作用域插槽（`#option`/`#selected`/`#empty`/`#error`）经 Vapor 原生 `<slot>` 传递
  响应式插槽 props，不使用 VNode 解析。

## 源码链接

- 组件：`packages/ui/src/select/select.vue`
- 类型：`packages/ui/src/select/types.ts`
- 样式：`packages/ui/src/select/style/index.css`
- 示例：`packages/ui/src/select/examples/`
