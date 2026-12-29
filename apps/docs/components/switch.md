# FitSwitch 开关

开关用于在两种互斥状态间即时切换。FitSwitch 渲染原生 `<button role="switch">`，
支持 loading、切换前钩子（beforeChange）、自定义承载值与开关文本，切换动画走设计 tokens。

## 安装及导入

```ts
import { FitSwitch } from '@geniusmanyxh/fit-ui/switch'
```

子路径入口自动加载公共主题、自身及依赖组件样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitSwitch } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style'
```

## 基础用法

<DemoFrame demo="core/switch/basic" title="基础用法" />

`v-model` 默认绑定 boolean；`activeValue` / `inactiveValue` 可自定义两态承载值。
`activeText` / `inactiveText` 显示开关文本；`disabled` 走原生属性，
`readonly` 阻断切换但保持可聚焦；`loading` 显示 spinner 并阻断切换。

## 加载与切换前钩子

<DemoFrame demo="core/switch/features" title="loading 与 beforeChange" />

`beforeChange` 在每次切换前调用：返回 `false`（或 Promise resolve `false` / reject）
取消本次切换；返回 Promise 期间显示 pending spinner 并阻断重复触发。
组件卸载后未决的异步结果被丢弃，不会更新已卸载组件。

## 实时 Props 调试

<DemoPanel
  demo="core/switch/basic"
  :controls="[
    { key: 'size', label: '尺寸', type: 'select', default: 'md', options: [
      { label: 'sm', value: 'sm' }, { label: 'md', value: 'md' }, { label: 'lg', value: 'lg' }] },
    { key: 'disabled', label: '禁用', type: 'switch', default: false },
    { key: 'readonly', label: '只读', type: 'switch', default: false },
    { key: 'loading', label: '加载中', type: 'switch', default: false },
    { key: 'status', label: '校验状态', type: 'select', default: '', options: [
      { label: '无', value: '' }, { label: 'error', value: 'error' },
      { label: 'success', value: 'success' }, { label: 'warning', value: 'warning' }] },
  ]"
/>

## Props

| 属性          | 说明                                                    | 类型                                | 默认值                               |
| ------------- | ------------------------------------------------------- | ----------------------------------- | ------------------------------------ |
| modelValue    | 开关值（v-model）                                       | `boolean \| string \| number`       | —                                    |
| disabled      | 禁用（原生 disabled，阻断切换）                         | `boolean`                           | `false`（可继承 FormItem）           |
| readonly      | 只读（`aria-readonly`，阻断切换但可聚焦）               | `boolean`                           | `false`                              |
| size          | 尺寸档位                                                | `'sm' \| 'md' \| 'lg'`              | `'md'`（可继承 FormItem / 全局配置） |
| status        | 校验状态（边框着色）                                    | `'error' \| 'success' \| 'warning'` | —（可继承 FormItem）                 |
| loading       | 加载中（spinner，阻断切换，保持可聚焦）                 | `boolean`                           | `false`                              |
| activeText    | 打开态文本                                              | `string`                            | —                                    |
| inactiveText  | 关闭态文本                                              | `string`                            | —                                    |
| activeValue   | 打开态自定义值                                          | `boolean \| string \| number`       | `true`                               |
| inactiveValue | 关闭态自定义值                                          | `boolean \| string \| number`       | `false`                              |
| beforeChange  | 切换前钩子；false / resolve false / reject 取消本次切换 | `() => boolean \| Promise<boolean>` | —                                    |

生效值优先级：显式 props > FormItem 上下文 > FitConfigProvider（仅 size）> 组件默认。

## Events

| 事件              | 说明                                      | 回调参数                               |
| ----------------- | ----------------------------------------- | -------------------------------------- |
| update:modelValue | 开关值变化（v-model）                     | `(value: boolean \| string \| number)` |
| change            | 切换成功提交时触发（取消 / 阻断时不触发） | `(value: boolean \| string \| number)` |

## Slots

无（文本经 `activeText` / `inactiveText` props 提供）。

## Exposes

| 方法    | 说明         |
| ------- | ------------ |
| focus() | 聚焦开关按钮 |
| blur()  | 失焦开关按钮 |

## CSS Variables

| 变量                                                    | 用途                    |
| ------------------------------------------------------- | ----------------------- |
| `--fit-control-height-sm` / `-md` / `-lg`               | 三档轨道高度            |
| `--fit-color-primary` / `-hover` / `-active`            | 打开态轨道及交互态      |
| `--fit-color-on-primary`                                | 滑块 / spinner 颜色     |
| `--fit-color-success` / `warning` / `danger`            | status 边框着色         |
| `--fit-color-bg-surface` / `--fit-color-border-control` | 关闭态轨道背景 / 边框   |
| `--fit-color-text-primary`                              | 开关文本                |
| `--fit-focus-ring-width` / `--fit-focus-ring-offset`    | 焦点环 2px / 外偏移 2px |
| `--fit-duration-base` / `--fit-duration-fast`           | 滑块位移动画 / 颜色过渡 |
| `--fit-border-width` / `--fit-space-*`                  | 边框与间距              |

组件内部变量 `--_fit-switch-*` 为实现细节，不属于公开 API。

## 无障碍

- 原生 `<button type="button" role="switch">`，`aria-checked` 反映开关状态；
  Enter / Space 由原生按钮语义触发切换，Tab 可聚焦。
- `disabled` 走原生属性；`loading` / beforeChange 等待期标注 `aria-busy="true"` 与
  `aria-disabled="true"`，保持可聚焦但阻断切换。
- `readonly` 标注 `aria-readonly="true"`；`status="error"` 标注 `aria-invalid`。
- 置于 FitFormItem 内时错误提示经 `aria-describedby` 关联。
- `focus-visible` 显示 2px 焦点环、外偏移 2px；滑块与 spinner 装饰 `aria-hidden`。

## Vue 3.6 Vapor 使用说明

- 组件为纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 不使用 `h()` / VNode / `getCurrentInstance()`；表单上下文经 `hasInjectionContext()`
  守卫的类型安全 Symbol 注入键传递。
- boolean props 显式 `default: undefined` 绕过 Vue Boolean casting，保证上下文回退生效。

## 源码链接

- 组件：`packages/ui/src/switch/switch.vue`
- 类型：`packages/ui/src/switch/types.ts`
- 样式：`packages/ui/src/switch/style/index.css`
- 示例：`packages/ui/src/switch/examples/`
