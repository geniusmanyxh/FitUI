# FitLoading 加载

加载用于在数据请求或异步操作期间给出视觉反馈。提供双形态（ADR-005 第 4 节）：
`FitLoading` 组件（独立指示器 / 覆盖容器 / 全屏遮罩）与 `vLoading` **Vapor 函数指令**
（容器遮罩 / fullscreen 修饰符全屏遮罩），指示器有 spin / pulse / dots 三种形态。

## 安装及导入

```ts
import { FitLoading, vLoading } from '@geniusmanyxh/fit-ui/loading'
```

子路径入口自动加载公共主题、自身及依赖组件样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitLoading, vLoading } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style'
```

## 基础用法

<DemoFrame demo="core/loading/basic" title="三形态指示器 / 覆盖容器 / 全屏" />

- 独立形态：`<FitLoading text="加载中…" />`，`type` 取 spin / pulse / dots，
  `size` 取 sm（16px）/ md（24px）/ lg（32px）。
- 覆盖容器形态：提供 default 插槽时渲染 `.fit-loading-container` 包裹业务内容，
  `loading` 控制覆盖层挂/卸，业务内容保留。
- 全屏形态：`fullscreen` Teleport 到 body + `nextZIndex()` 分配层级 +
  `teleportProps` 继承主题；`lock` 锁定 body 滚动（计数锁）。

## v-loading 指令

<DemoFrame demo="core/loading/directive" title="容器遮罩与 fullscreen 修饰符" />

```vue
<div v-loading="busy">容器业务内容</div>
<div v-loading.fullscreen="pageBusy">全屏宿主</div>
<div v-loading>无 value 恒激活</div>
```

指令内部自建响应式 effect 读取绑定值：为 true 挂遮罩、false 卸载并还原宿主
`position` / `aria-busy`；无 value 时恒激活。`fullscreen` 修饰符把遮罩挂到 body，
经 `nextZIndex()` 分配层级、锁定 body 滚动并继承 Provider 主题。

## 实时 Props 调试

<DemoPanel
  demo="core/loading/basic"
  :controls="[
    { key: 'type', label: '形态', type: 'select', default: 'spin', options: [
      { label: 'spin', value: 'spin' }, { label: 'pulse', value: 'pulse' },
      { label: 'dots', value: 'dots' }] },
    { key: 'size', label: '尺寸', type: 'select', default: 'md', options: [
      { label: 'sm', value: 'sm' }, { label: 'md', value: 'md' }, { label: 'lg', value: 'lg' }] },
    { key: 'loading', label: '加载中', type: 'switch', default: true },
  ]"
/>

## Props（FitLoading 组件）

| 属性       | 说明                                              | 类型                          | 默认值                                                |
| ---------- | ------------------------------------------------- | ----------------------------- | ----------------------------------------------------- |
| text       | 加载文案（无文案时以 aria-label 兜底）            | `string`                      | —（缺省用语言字典：zh-CN「加载中」/ en-US `Loading`） |
| type       | 指示器形态                                        | `'spin' \| 'pulse' \| 'dots'` | `'spin'`                                              |
| size       | 指示器尺寸（sm=16 / md=24 / lg=32）               | `'sm' \| 'md' \| 'lg'`        | `'md'`                                                |
| fullscreen | 全屏遮罩（Teleport body + nextZIndex + 主题继承） | `boolean`                     | `false`                                               |
| lock       | fullscreen 时锁定 body 滚动（计数锁）             | `boolean`                     | `false`                                               |
| loading    | 是否加载中：独立/全屏控制显隐，覆盖容器控制覆盖层 | `boolean`                     | `true`                                                |

## vLoading 指令签名（破坏性变更）

```ts
type VaporDirective<El, Value, Mod> = (
  el: El,
  value?: () => Value,
  argument?: string,
  modifiers?: Partial<Record<Mod, true>>,
) => (() => void) | void
```

**与 1.x 对象式指令的差异（ADR-005 第 4 节）**：

- 1.x VDOM 对象式指令（`{ mounted, updated, unmounted }`）在 Vapor 中不被支持
  （运行时 warn + 跳过）。`vLoading` 为**函数指令**：调用即安装，返回 cleanup 函数。
- `value` 参数是**取值函数** `() => boolean` 而非布尔值：指令内部自建 effect 读取
  `value()` 实现响应式挂/卸，模板编译产物自动包装，业务写法仍是 `v-loading="busy"`。
- 生命周期钩子不再存在：卸载/更新统一由 cleanup 与内部 effect 承担；
  cleanup 停止 effect 并移除附加 DOM、还原宿主定位与 aria 状态、释放滚动锁。
- 1.x 的 `background` / `customClass` / `target` 参数移除：遮罩色走语义 token，
  全屏走 `fullscreen` 修饰符。
- 尺寸档位 `small/medium/large` → `sm/md/lg`（组件 props）。

## Slots

| 插槽    | 说明                                                 |
| ------- | ---------------------------------------------------- |
| default | 业务内容；提供时进入覆盖容器形态，loading 控制覆盖层 |

## CSS Variables

| 变量                         | 用途                       |
| ---------------------------- | -------------------------- |
| `--fit-color-primary`        | 指示器与文案颜色           |
| `--fit-color-bg-surface`     | 遮罩色派生基底（明暗自动） |
| `--fit-icon-size-16` / `-24` | sm / md / lg 指示器尺寸    |
| `--fit-space-8`              | 指示器与文案间距           |
| `--fit-font-*`               | 文案排版                   |

遮罩色由 `--fit-loading-mask` 内部变量从 `--fit-color-bg-surface` 派生，属于实现细节；
fullscreen 层级经 `nextZIndex()` 内联分配，禁硬编码 z-index。

## 无障碍

- 指示器容器 `role="status"` + `aria-live="polite"`；无文案时 `aria-label` 取语言字典
  （zh-CN「加载中」/ en-US `Loading`）兜底。
- 装饰性指示器（SVG / 脉冲 / 三点）`aria-hidden`。
- 容器指令激活时宿主标注 `aria-busy="true"`，卸载时移除。
- `prefers-reduced-motion: reduce` 时停用旋转/脉冲/跳动动画。

## Vue 3.6 Vapor 使用说明

- 组件为纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- `vLoading` 为 Vapor 函数指令：内部 `watchEffect` 读取 `value()`，cleanup 停止 effect；
  不挂载组件树、不使用 VDOM 对象式钩子。
- fullscreen（组件与指令）经 `useConfig().teleportProps` 继承局部 Provider 主题，
  滚动锁消费 Lead 冻结的 `overlay` 模块（`useScrollLock` 计数锁）。

## 源码链接

- 组件：`packages/ui/src/loading/loading.vue`
- 指示器：`packages/ui/src/loading/spinner.vue`
- 指令：`packages/ui/src/loading/directive.ts`
- 类型：`packages/ui/src/loading/types.ts`
- 样式：`packages/ui/src/loading/style/index.css`
- 示例：`packages/ui/src/loading/examples/`
