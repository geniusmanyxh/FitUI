# FitDateRangePicker 日期区间选择器

日期区间选择器用于选择起止日期。FitDateRangePicker 采用本地日历值约定：绑定值为
`[开始日期, 结束日期]`（均为 `YYYY-MM-DD` 字符串）或 `null`，解析、格式化、比较与加减均基于
年月日分量或纯整数运算，**不经过 UTC 转换**，避免时区导致日期偏移。组件提供左右双面板联动
（跨月/跨年边界正确）、快捷范围（`presets`）、禁用日期（`disabledDate` 与 `min`/`max` 边界）、
清空、完整日历键盘模式与 Form 表单集成；浮层经统一 `position.ts` 定位 + `nextZIndex` 层级 +
teleport 主题继承，不绑定第三方日期库。

## 安装及导入

```ts
import { FitDateRangePicker } from '@geniusmanyxh/fit-ui/date-range-picker'
```

子路径入口自动加载公共主题、自身及依赖组件样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitDateRangePicker } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style'
```

## 基础用法

<DemoFrame demo="core/date-range-picker/basic" title="基础用法" />

`v-model` 绑定 `FitDateRangeValue`（`[start, end]` 或 `null`）；`size` 提供 sm/md/lg 三档；
未选择时展示 `placeholder`（默认语言字典：zh-CN「请选择日期范围」/ en-US `Select date range`）。
点击触发器展开左右双面板（左面板为当前月、右面板为次月），先点击开始日期、再点击结束日期即
完成选择并关闭；再次打开时视图定位到已选区间开始日期所在月份。

## 双面板、快捷范围、禁用日期与边界

<DemoFrame demo="core/date-range-picker/features" title="功能特性" />

- **双面板联动**：左面板上一月 / 右面板下一月按钮同时平移两个月视图；键盘
  PageUp/PageDown 切换月份（Shift 切换年份）时活动日期自动保持在可见双月内，跨年边界正确。
- **结束不得早于开始**：第二次点击早于开始日期时重置开始日期（不产生倒序区间）；同日区间
  `[date, date]` 合法；受控 `modelValue` 若为倒序、非法日期或结构错误则按空值展示（拒绝非法输入）。
- `disabledDate`：传入 `(date: string) => boolean`，返回 `true` 的日期不可选
  （`aria-disabled="true"`，可聚焦查看但点击/Enter 不生效）。**区间内禁用日期策略**：仅限制
  区间端点，区间可以跨越禁用日期（例如禁用周末仍可选择跨周末的连续区间）。
- `min` / `max`：闭区间边界（`YYYY-MM-DD`），越界日期自动禁用；非法边界值忽略。
- `presets`：快捷范围项列表（`{ label, value: [start, end] }`），点击即选中并关闭；倒序、
  非法日期或含禁用端点的快捷项标记 `aria-disabled="true"` 且点击不生效。
- `clearable`：有值且悬停/聚焦/展开时显示清空按钮，点击清空为 `null` 并发出
  `update:modelValue` / `change` / `clear`。
- `v-model:open`：受控读写浮层显隐；`teleport=false` 时浮层内联渲染（画廊/演示用）。

## 状态与表单校验

<DemoFrame demo="core/date-range-picker/states" title="状态与表单" />

`disabled` 禁用、`readonly` 只读（可聚焦查看但不可打开或修改）、`status` 输出
error/success/warning 边框着色。置于 FitFormItem 内时，选择/清空触发 `change` 校验、
失焦触发 `blur` 校验（`validateEvent=false` 可关闭）；错误状态经上下文传导为
`status="error"`，错误提示 id 自动并入 `aria-describedby`；Form 的 `disabled`
经上下文传导到日期区间选择器。`name` 渲染 hidden input 参与原生表单提交（值为 `start,end`）。

## 实时 Props 调试

<DemoPanel
  demo="core/date-range-picker/basic"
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

| 属性          | 说明                                                                    | 类型                                | 默认值                                                            |
| ------------- | ----------------------------------------------------------------------- | ----------------------------------- | ----------------------------------------------------------------- |
| modelValue    | 绑定值（v-model）：`[start, end]` 本地日期字符串，空值为 `null`         | `[string, string] \| null`          | `null`                                                            |
| open          | 浮层展开状态（v-model:open）                                            | `boolean`                           | `false`                                                           |
| placeholder   | 占位文本                                                                | `string`                            | —（语言字典：zh-CN「请选择日期范围」/ en-US `Select date range`） |
| disabled      | 禁用                                                                    | `boolean`                           | `false`（可继承 FormItem）                                        |
| readonly      | 只读：可聚焦查看但不可打开或修改                                        | `boolean`                           | `false`                                                           |
| clearable     | 可清空：有值且悬停/聚焦/展开时显示清空按钮，清空为 `null`               | `boolean`                           | `false`                                                           |
| size          | 尺寸档位                                                                | `'sm' \| 'md' \| 'lg'`              | `'md'`（可继承 FormItem / 全局配置）                              |
| status        | 校验状态（边框着色）                                                    | `'error' \| 'success' \| 'warning'` | —（可继承 FormItem）                                              |
| disabledDate  | 禁用日期判定：返回 `true` 表示该日期不可选（与 min/max 叠加，仅限端点） | `(date: string) => boolean`         | —                                                                 |
| min           | 最小可选日期（`YYYY-MM-DD`，含边界；非法值忽略）                        | `string`                            | —                                                                 |
| max           | 最大可选日期（`YYYY-MM-DD`，含边界；非法值忽略）                        | `string`                            | —                                                                 |
| presets       | 快捷范围项列表（如最近 7 天/最近 30 天/本月），点击即选中并关闭         | `FitDateRangePreset[]`              | `[]`                                                              |
| placement     | 浮层弹出方位（统一 FitPlacement）                                       | `FitPlacement`                      | `'bottom-start'`                                                  |
| teleport      | 浮层传送到 body（fixed），false 时内联 absolute                         | `boolean`                           | `true`                                                            |
| name          | 原生表单字段名（渲染 hidden input，值为 `start,end`）                   | `string`                            | —                                                                 |
| id            | 触发器元素 id；缺省生成稳定 id（禁实例 UID）                            | `string`                            | —                                                                 |
| label         | 可访问名称前缀（与当前显示值组合为 aria-label）                         | `string`                            | —                                                                 |
| required      | 必填语义（aria-required）                                               | `boolean`                           | `false`                                                           |
| describedBy   | 说明元素 id（aria-describedby，与 FormItem 错误 id 合并）               | `string`                            | —                                                                 |
| validateEvent | 值变化/失焦时回报 FormItem 校验                                         | `boolean`                           | `true`                                                            |

生效值优先级：显式 props > FormItem 上下文 > FitConfigProvider（仅 size）> 组件默认。

## Events

| 事件              | 说明                                    | 回调参数                     |
| ----------------- | --------------------------------------- | ---------------------------- |
| update:modelValue | 选中/清空时触发（v-model）              | `(value: FitDateRangeValue)` |
| update:open       | 浮层展开/收起（v-model:open）           | `(open: boolean)`            |
| change            | 绑定值变化（与 update:modelValue 同值） | `(value: FitDateRangeValue)` |
| clear             | 点击清空按钮或调用 clear()              | —                            |
| focus             | 触发器聚焦                              | `(event: FocusEvent)`        |
| blur              | 焦点离开组件（触发器与浮层整体失焦）    | `(event: FocusEvent)`        |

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

| 变量                                                         | 用途                              |
| ------------------------------------------------------------ | --------------------------------- |
| `--fit-control-height-sm` / `-md` / `-lg`                    | 三档触发器高度                    |
| `--fit-radius-md` / `--fit-radius-sm`                        | 触发器/浮层圆角、日期与快捷项圆角 |
| `--fit-color-bg-surface` / `--fit-color-border-control`      | 触发器背景 / 边框                 |
| `--fit-color-bg-elevated` / `--fit-color-border`             | 浮层背景 / 边框                   |
| `--fit-color-primary` / `-hover` / `-active` / `-on-primary` | 聚焦边框、选中端点、区间高亮      |
| `--fit-color-success` / `warning` / `danger`                 | status 边框着色                   |
| `--fit-color-text-primary` / `--fit-color-text-secondary`    | 正文 / 占位、非本月与禁用日期     |
| `--fit-color-bg-page`                                        | 只读触发器背景                    |
| `--fit-state-hover-bg` / `--fit-state-active-bg`             | 日期/导航/快捷项悬停与激活状态层  |
| `--fit-text-body-size` / `--fit-text-aux-size`               | 正文 / 星期与快捷项字号           |
| `--fit-text-body-line-height` / `--fit-text-aux-line-height` | 正文 / 辅助文本行高               |
| `--fit-font-family`                                          | 组件字体族                        |
| `--fit-font-weight-regular` / `--fit-font-weight-semibold`   | 星期 / 月份标题、今天与选中端点   |
| `--fit-opacity-disabled`                                     | 禁用态整体透明度                  |
| `--fit-icon-size-14` / `--fit-icon-size-16`                  | 清空 / 日历与导航图标             |
| `--fit-focus-ring-width` / `--fit-focus-ring-offset`         | 焦点环 2px / 外偏移 2px           |
| `--fit-shadow-sm`                                            | 浮层阴影（明暗语义令牌）          |
| `--fit-motion-duration-fast` / `--fit-motion-ease-standard`  | 过渡与淡入动效                    |
| `--fit-border-width` / `--fit-space-*`                       | 边框与间距                        |

组件内部变量 `--_fit-date-range-picker-*` 为实现细节，不属于公开 API。

## 无障碍

- 触发器为原生 `<button type="button">`，`aria-haspopup="dialog"` + `aria-expanded` /
  `aria-controls` 关联浮层；`label` 与当前显示值组合输出 `aria-label`（保证可访问名称
  包含可见文本），`required`/`status="error"` 分别标注 `aria-required`/`aria-invalid`，
  `describedBy` 与 FormItem 错误 id 合并输出 `aria-describedby`。
- 浮层 `role="dialog"` + `aria-label`（语言字典：zh-CN「选择日期范围」/ en-US `Choose date range`）；
  左右面板各为 `role="grid"` 表格，星期列为 `scope="col"` 表头，日期格 `aria-selected`，
  日期按钮 `aria-label` 为本地化完整日期（zh-CN「2026年12月1日」/ en-US `12/1/2026`），
  今天标注 `aria-current="date"`，禁用日期标注 `aria-disabled="true"`（仍可聚焦查看）。
- 键盘完整日历模式：触发器 ArrowDown/ArrowUp/Enter/Space 展开；网格内
  ArrowLeft/Right 前后一天、ArrowUp/Down 前后一周、Home/End 当前周首尾（周一/周日）、
  PageUp/PageDown 切换月份（Shift 切换年份）、Enter/Space 选择、Escape 关闭并还原焦点；
  月份标题 `aria-live="polite"` 播报切换。
- Tab 焦点圈定在浮层内循环（首尾互跳）；外部点击/Esc 关闭后焦点还原到打开前的元素
  （仅当焦点仍在浮层内或已回落 body 时，避免抢焦点）。
- 清空按钮可访问名称取语言字典（zh-CN「清空」/ en-US `Clear`），`tabindex="-1"`
  不进入 Tab 序列；上一月/下一月按钮可访问名称取语言字典。
- `prefers-reduced-motion: reduce` 时禁用淡入与过渡动效。

## Vue 3.6 Vapor 使用说明

- 组件为纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 不使用 `h()` / VNode / `getCurrentInstance()`；表单/全局上下文经
  `hasInjectionContext()` 守卫的类型安全 Symbol 注入键传递。
- 稳定 id 由模块级计数器生成（禁实例 UID）；浮层经 `nextZIndex` +
  `teleportProps` + `overlay/position.ts` 统一契约，Esc/外部点击经共享栈接线，
  Tab 圈定复用 `useFocusTrap`，并按 roving tabindex 的真实可聚焦顺序补齐首尾循环。
- 日期计算复用 `packages/ui/src/date/` 纯函数（本地日历值，禁止 UTC 转换），
  区间校验/归一化使用 `isValidDateRange` / `normalizeDateRange`。
- boolean props 显式 `default: undefined` 绕过 Vue Boolean casting，保证上下文回退生效。

## 源码链接

- 组件：`packages/ui/src/date-range-picker/date-range-picker.vue`
- 类型：`packages/ui/src/date-range-picker/types.ts`
- 日期工具：`packages/ui/src/date/index.ts`
- 样式：`packages/ui/src/date-range-picker/style/index.css`
- 示例：`packages/ui/src/date-range-picker/examples/`
