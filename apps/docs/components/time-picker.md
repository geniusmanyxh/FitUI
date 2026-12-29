# FitTimePicker 时间选择器

时间选择器用于选择时/分/秒。FitTimePicker 采用本地时间值约定：绑定值为
`HH:mm:ss` 字符串或 `null`，解析、格式化、比较、步长对齐与范围判定均基于时分秒分量或
纯整数秒运算，**不经过 UTC 转换**，避免时区导致时间偏移。组件提供时/分/秒三列选择、
步长（`step`）、时间限制（`min`/`max` 与 `disabledTime`）、清空、完整键盘操作与 Form
表单集成；浮层经统一 `position.ts` 定位 + `nextZIndex` 层级 + teleport 主题继承，
不绑定第三方日期库。

## 安装及导入

```ts
import { FitTimePicker } from '@geniusmanyxh/fit-ui/time-picker'
```

子路径入口自动加载公共主题、自身及依赖组件样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitTimePicker } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style'
```

## 基础用法

<DemoFrame demo="core/time-picker/basic" title="基础用法" />

`v-model` 绑定 `FitTimeValue`（`HH:mm:ss` 或 `null`）；`size` 提供 sm/md/lg 三档；
未选择时展示 `placeholder`（默认语言字典：zh-CN「请选择时间」/ en-US `Select time`）。
点击触发器展开浮层，时/分/秒三列分别以 `role="listbox"` + `role="option"` 呈现；
点击任一列选项即时更新绑定值并保持浮层展开，便于连续选择时/分/秒；点击触发器、外部区域
或按 Escape 关闭浮层。空值打开时活动项定位到当前本地时间（按步长向下对齐并钳制到
`min`/`max` 闭区间内）。

## 步长、时间限制与清空

<DemoFrame demo="core/time-picker/features" title="功能特性" />

- `step`：步长（秒），默认 `1`。合法值为 `1/2/3/4/5/6/10/12/15/20/30`（秒级步长，秒列按
  该步长递增）或 `60/120/180/300/600/900/1200/1800/3600`（分钟级步长，秒列固定 `00`，
  分钟列按 `step / 60` 递增）；非法值（非正整数、不在合法集合）回退为 `1`。
- `min` / `max`：闭区间时间边界（`HH:mm:ss`），越界选项自动禁用；非法边界值忽略；
  当 `min` 晚于 `max` 时视为空区间，全部选项禁用且受控值按空值展示。边界会按步长
  向上/向下对齐到有效网格（如 `min="09:30:15"` 且 `step=60` 时最早可选 `09:31:00`）。
- `disabledTime`：传入 `(time: string) => boolean`，返回 `true` 表示该时间不可选
  （与 `min`/`max` 叠加）。列选项按“当前其他分量 + 本项”组合并钳制到有效区间后的候选
  时间判定禁用；若钳制改变了所选分量（如整体早于 `min` 的小时），该项同样禁用。
- **非法输入拒绝**：受控 `modelValue` 须为合法 `HH:mm:ss`、位于步长网格且处于
  `min`/`max` 闭区间内，否则按空值展示（拒绝非法输入并保持受控值一致）；选择/清空
  只发出合法值。
- `clearable`：有值且悬停/聚焦/展开时显示清空按钮，点击清空为 `null` 并发出
  `update:modelValue` / `change` / `clear`。
- `v-model:open`：受控读写浮层显隐；`teleport=false` 时浮层内联渲染（画廊/演示用）。

## 状态与表单校验

<DemoFrame demo="core/time-picker/states" title="状态与表单" />

`disabled` 禁用、`readonly` 只读（可聚焦查看但不可打开或修改）、`status` 输出
error/success/warning 边框着色。置于 FitFormItem 内时，选择/清空触发 `change` 校验、
失焦触发 `blur` 校验（`validateEvent=false` 可关闭）；错误状态经上下文传导为
`status="error"`，错误提示 id 自动并入 `aria-describedby`；Form 的 `disabled`
经上下文传导到时间选择器。`name` 渲染 hidden input 参与原生表单提交。

## 实时 Props 调试

<DemoPanel
  demo="core/time-picker/basic"
  :controls="[
    { key: 'size', label: '尺寸', type: 'select', default: 'md', options: [
      { label: 'sm', value: 'sm' }, { label: 'md', value: 'md' }, { label: 'lg', value: 'lg' }] },
    { key: 'disabled', label: '禁用', type: 'switch', default: false },
    { key: 'readonly', label: '只读', type: 'switch', default: false },
    { key: 'clearable', label: '可清空', type: 'switch', default: false },
    { key: 'status', label: '校验状态', type: 'select', default: '', options: [
      { label: '无', value: '' }, { label: 'error', value: 'error' },
      { label: 'success', value: 'success' }, { label: 'warning', value: 'warning' }] },
  ]"
/>

## Props

| 属性          | 说明                                                                            | 类型                                | 默认值                                                  |
| ------------- | ------------------------------------------------------------------------------- | ----------------------------------- | ------------------------------------------------------- |
| modelValue    | 绑定值（v-model）：`HH:mm:ss` 本地时间字符串，空值为 `null`                     | `string \| null`                    | `null`                                                  |
| open          | 浮层展开状态（v-model:open）                                                    | `boolean`                           | `false`                                                 |
| placeholder   | 占位文本                                                                        | `string`                            | —（语言字典：zh-CN「请选择时间」/ en-US `Select time`） |
| disabled      | 禁用                                                                            | `boolean`                           | `false`（可继承 FormItem）                              |
| readonly      | 只读：可聚焦查看但不可打开或修改                                                | `boolean`                           | `false`                                                 |
| clearable     | 可清空：有值且悬停/聚焦/展开时显示清空按钮，清空为 `null`                       | `boolean`                           | `false`                                                 |
| size          | 尺寸档位                                                                        | `'sm' \| 'md' \| 'lg'`              | `'md'`（可继承 FormItem / 全局配置）                    |
| status        | 校验状态（边框着色）                                                            | `'error' \| 'success' \| 'warning'` | —（可继承 FormItem）                                    |
| step          | 步长（秒）：1/2/3/4/5/6/10/12/15/20/30 或 60/120/180/300/600/900/1200/1800/3600 | `number`                            | `1`                                                     |
| min           | 最小可选时间（`HH:mm:ss`，含边界；非法值忽略）                                  | `string`                            | —                                                       |
| max           | 最大可选时间（`HH:mm:ss`，含边界；非法值忽略）                                  | `string`                            | —                                                       |
| disabledTime  | 禁用时间判定：返回 `true` 表示该时间不可选（与 min/max 叠加，按候选时间判定）   | `(time: string) => boolean`         | —                                                       |
| placement     | 浮层弹出方位（统一 FitPlacement）                                               | `FitPlacement`                      | `'bottom-start'`                                        |
| teleport      | 浮层传送到 body（fixed），false 时内联 absolute                                 | `boolean`                           | `true`                                                  |
| name          | 原生表单字段名（渲染 hidden input）                                             | `string`                            | —                                                       |
| id            | 触发器元素 id；缺省生成稳定 id（禁实例 UID）                                    | `string`                            | —                                                       |
| label         | 可访问名称前缀（与当前显示值组合为 aria-label）                                 | `string`                            | —                                                       |
| required      | 必填语义（aria-required）                                                       | `boolean`                           | `false`                                                 |
| describedBy   | 说明元素 id（aria-describedby，与 FormItem 错误 id 合并）                       | `string`                            | —                                                       |
| validateEvent | 值变化/失焦时回报 FormItem 校验                                                 | `boolean`                           | `true`                                                  |

生效值优先级：显式 props > FormItem 上下文 > FitConfigProvider（仅 size）> 组件默认。

## Events

| 事件              | 说明                                    | 回调参数                |
| ----------------- | --------------------------------------- | ----------------------- |
| update:modelValue | 选中/清空时触发（v-model）              | `(value: FitTimeValue)` |
| update:open       | 浮层展开/收起（v-model:open）           | `(open: boolean)`       |
| change            | 绑定值变化（与 update:modelValue 同值） | `(value: FitTimeValue)` |
| clear             | 点击清空按钮或调用 clear()              | —                       |
| focus             | 触发器聚焦                              | `(event: FocusEvent)`   |
| blur              | 焦点离开组件（触发器与浮层整体失焦）    | `(event: FocusEvent)`   |

## Slots

无。

## Exposes

| 方法    | 说明                                                     |
| ------- | -------------------------------------------------------- |
| focus() | 聚焦触发器                                               |
| blur()  | 失焦触发器                                               |
| clear() | 清空值并发出 change/clear 事件（禁用/只读/已为空时忽略） |
| open()  | 打开浮层（禁用/只读时忽略）                              |
| close() | 关闭浮层                                                 |

## CSS Variables

| 变量                                                         | 用途                           |
| ------------------------------------------------------------ | ------------------------------ |
| `--fit-control-height-sm` / `-md` / `-lg`                    | 三档触发器高度                 |
| `--fit-radius-md` / `--fit-radius-sm`                        | 触发器/浮层圆角、列与选项圆角  |
| `--fit-color-bg-surface` / `--fit-color-border-control`      | 触发器背景 / 边框              |
| `--fit-color-bg-elevated` / `--fit-color-border`             | 浮层背景 / 边框                |
| `--fit-color-primary` / `-hover` / `-active` / `-on-primary` | 聚焦边框、选中项、悬停与激活态 |
| `--fit-color-success` / `warning` / `danger`                 | status 边框着色                |
| `--fit-color-text-primary` / `--fit-color-text-secondary`    | 正文 / 占位、列标题与禁用项    |
| `--fit-color-bg-page`                                        | 只读触发器背景                 |
| `--fit-state-hover-bg` / `--fit-state-active-bg`             | 选项悬停与激活状态层           |
| `--fit-text-body-size` / `--fit-text-aux-size`               | 正文 / 列标题字号              |
| `--fit-text-body-line-height` / `--fit-text-aux-line-height` | 正文 / 辅助文本行高            |
| `--fit-font-family`                                          | 组件字体族                     |
| `--fit-font-weight-regular` / `--fit-font-weight-semibold`   | 列标题 / 选中项字重            |
| `--fit-opacity-disabled`                                     | 禁用态整体透明度               |
| `--fit-icon-size-14` / `--fit-icon-size-16`                  | 清空 / 时钟图标                |
| `--fit-focus-ring-width` / `--fit-focus-ring-offset`         | 焦点环 2px / 外偏移 2px        |
| `--fit-shadow-sm`                                            | 浮层阴影（明暗语义令牌）       |
| `--fit-motion-duration-fast` / `--fit-motion-ease-standard`  | 过渡与淡入动效                 |
| `--fit-border-width` / `--fit-space-*`                       | 边框与间距                     |

组件内部变量 `--_fit-time-picker-*` 为实现细节，不属于公开 API。

## 无障碍

- 触发器为原生 `<button type="button">`，`aria-haspopup="dialog"` + `aria-expanded` /
  `aria-controls` 关联浮层；`label` 与当前显示值组合输出 `aria-label`（保证可访问名称
  包含可见文本），`required`/`status="error"` 分别标注 `aria-required`/`aria-invalid`，
  `describedBy` 与 FormItem 错误 id 合并输出 `aria-describedby`。
- 浮层 `role="dialog"` + `aria-label`（语言字典：zh-CN「选择时间」/ en-US `Choose time`）；
  时/分/秒三列各为 `role="listbox"`，可访问名称取语言字典（zh-CN「时/分/秒」/
  en-US `Hour/Minute/Second`）；选项为 `role="option"` + `aria-selected`，禁用项标注
  `aria-disabled="true"`（仍可聚焦查看）。
- 键盘完整操作：触发器 ArrowDown/ArrowUp/Enter/Space 展开；列内 ArrowUp/ArrowDown 在
  可用选项间移动并首尾循环（跳过禁用项）、Home/End 跳到首/末可用项、ArrowLeft/ArrowRight
  切换列、Enter/Space 选中当前列活动项并保持浮层展开、Escape 关闭并还原焦点；
  Tab 焦点圈定在浮层内循环（三列活动项首尾互跳）。
- 外部点击/Esc 关闭后焦点还原到打开前的元素（仅当焦点仍在浮层内或已回落 body 时，
  避免抢焦点）。
- 清空按钮可访问名称取语言字典（zh-CN「清空」/ en-US `Clear`），`tabindex="-1"`
  不进入 Tab 序列。
- `prefers-reduced-motion: reduce` 时禁用淡入与过渡动效。

## Vue 3.6 Vapor 使用说明

- 组件为纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 不使用 `h()` / VNode / `getCurrentInstance()`；表单/全局上下文经
  `hasInjectionContext()` 守卫的类型安全 Symbol 注入键传递。
- 稳定 id 由模块级计数器生成（禁实例 UID）；浮层经 `nextZIndex` +
  `teleportProps` + `overlay/position.ts` 统一契约，Esc/外部点击经共享栈接线，
  Tab 圈定复用 `useFocusTrap`，并按 roving tabindex 的真实可聚焦顺序补齐首尾循环。
- 时间计算复用 `packages/ui/src/time/` 纯函数（本地时间值，禁止 UTC 转换）。
- boolean props 显式 `default: undefined` 绕过 Vue Boolean casting，保证上下文回退生效。

## 源码链接

- 组件：`packages/ui/src/time-picker/time-picker.vue`
- 类型：`packages/ui/src/time-picker/types.ts`
- 时间工具：`packages/ui/src/time/index.ts`
- 样式：`packages/ui/src/time-picker/style/index.css`
- 示例：`packages/ui/src/time-picker/examples/`
