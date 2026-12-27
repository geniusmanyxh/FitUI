# FitConfigProvider 全局配置

全局配置提供者：向子树注入主题模式、控件尺寸、品牌主色与语言。根 Provider 创建全局
主题状态（单 `matchMedia` 监听 + 单份持久化），嵌套 Provider 复用状态并做局部覆盖；
颜色全部走语义 tokens，明暗两套独立定义，品牌主色自动派生 hover/active/on-primary。

## 安装及导入

```ts
import { FitConfigProvider } from '@geniusmanyxh/fit-ui/config-provider'
```

子路径入口自动加载公共主题、自身及依赖组件样式；全量引入时使用根入口并显式引入全量样式：

```ts
import { FitConfigProvider } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style'
```

## 基础用法

<DemoFrame demo="core/config-provider/basic" title="亮色根 Provider + 嵌套局部暗色" />

演示框由 DemoFrame 提供：同步更新的示例源码、一键复制、独立打开 Playground；
明暗模式跟随文档站主题切换，独立打开时可经 URL `?theme=light|dark` 指定。

```vue
<script setup lang="ts" vapor>
import { FitConfigProvider } from '@geniusmanyxh/fit-ui/config-provider'
</script>

<template>
  <FitConfigProvider theme="light" size="md" locale="zh-CN">
    <FitButton color="primary">主要操作</FitButton>
    <FitConfigProvider theme="dark" primary-color="#8b5cf6">
      <!-- 局部覆盖只影响本子树，品牌色交互态自动派生 -->
      <FitButton color="primary">局部暗色</FitButton>
    </FitConfigProvider>
  </FitConfigProvider>
</template>
```

生效值优先级：显式 props > 上层 Provider > 全局用户设置 > OS 偏好（主题）/ 组件默认（尺寸等）。

## 暗色模式与局部覆盖

<DemoFrame demo="core/config-provider/dark" title="暗色根 Provider + 嵌套局部亮色" />

`theme="light|dark"` 强制生效；`theme="system"` 跟随 OS；未设置时继承上层 / 全局用户设置。
同一页面内可明暗混排：嵌套 Provider 只覆盖本子树，不影响兄弟子树与全局状态。

## 国际化与语言切换

<DemoFrame demo="core/config-provider/locale" title="语言切换与嵌套 Provider" />

内置 `zh-CN`（默认）与 `en-US` 两套类型化文案字典，覆盖组件文案、占位提示、表单校验消息与
ARIA 标签；未识别语言（如 `fr-FR`）回退 `zh-CN`。`locale` 可继承上层 Provider，也可在任意
子树嵌套覆盖；运行时切换后已渲染文案与校验错误响应式更新。显式传入的组件文案 props 始终优先于
字典。完整说明与覆盖清单见 [国际化](/guide/i18n)。

```ts
import {
  fitLocaleMessages,
  getFitLocaleMessages,
  resolveFitLocale,
  useLocale,
  type FitLocale,
  type FitLocaleMessages,
} from '@geniusmanyxh/fit-ui/config-provider'

const { locale, messages } = useLocale()
```

`useLocale()` 返回当前生效语言的 `ComputedRef`（`locale` 与 `messages`），供自定义组件读取字典；
`resolveFitLocale(locale?)` 解析语言标记，`getFitLocaleMessages(locale?)` 返回对应字典。
`FitLocale`、`FitLocaleMessages` 等类型同时从根入口 `@geniusmanyxh/fit-ui` 导出。

## 实时 Props 调试

<DemoPanel
  demo="core/config-provider/basic"
  :controls="[
    { key: 'theme', label: '主题模式', type: 'select', default: 'light', options: [
      { label: 'light', value: 'light' }, { label: 'dark', value: 'dark' },
      { label: 'system', value: 'system' }] },
    { key: 'size', label: '控件尺寸', type: 'select', default: 'md', options: [
      { label: '小（sm）', value: 'sm' }, { label: '中（md）', value: 'md' },
      { label: '大（lg）', value: 'lg' }] },
    { key: 'primaryColor', label: '品牌色', type: 'text', default: '#0f766e' },
    { key: 'locale', label: '语言', type: 'text', default: 'zh-CN' },
  ]"
/>

## Props

| 属性         | 说明                                                         | 类型                            | 默认值                   |
| ------------ | ------------------------------------------------------------ | ------------------------------- | ------------------------ |
| theme        | 局部主题覆盖：light/dark 强制，system 跟随 OS                | `'light' \| 'dark' \| 'system'` | —（继承上层 / 全局设置） |
| size         | 控件尺寸档位（sm 28 / md 36 / lg 44px）                      | `'sm' \| 'md' \| 'lg'`          | `'md'`（可继承上层）     |
| primaryColor | 自定义品牌主色（hex），派生交互态并以 CSS 变量注入子树       | `string`                        | —                        |
| locale       | 语言标记：`zh-CN` / `en-US`，其余回退 `zh-CN`                | `string`                        | `'zh-CN'`（可继承上层）  |
| storageKey   | 根 Provider 主题持久化的 localStorage 键；嵌套 Provider 忽略 | `string`                        | `'fit-theme'`            |

## Events

无。

## Slots

| 插槽    | 说明           |
| ------- | -------------- |
| default | 配置作用的子树 |

## Exposes

| 方法          | 说明                                                                                   |
| ------------- | -------------------------------------------------------------------------------------- |
| teleportProps | Teleport 浮层根节点绑定属性（`data-fit-theme` + 品牌色变量），供脱离子树的浮层继承主题 |

## CSS Variables

| 变量                                    | 用途                                    |
| --------------------------------------- | --------------------------------------- |
| `--fit-color-primary`                   | 品牌主色（primaryColor 设置时注入子树） |
| `--fit-color-primary-hover` / `-active` | 品牌色交互态（按生效主题自动派生）      |
| `--fit-color-on-primary`                | 品牌色底上的前景色（对比度派生）        |

未设置 primaryColor 时不注入上述变量，子树沿用全局默认品牌色；其余语义变量由
`data-fit-theme` 驱动，见 [设计令牌](/theme/tokens)。

## 无障碍

- 主题切换不改变焦点与 DOM 顺序；明暗两套语义色对比度均满足 WCAG AA。
- `prefers-reduced-motion` 下主题过渡动画自动禁用。

## Vue 3.6 Vapor 使用说明

- 纯 Vapor SFC（`<script setup lang="ts" vapor>`），应用须使用 `createVaporApp()`。
- 根 Provider 创建全局主题状态，嵌套 Provider 经注入复用，保证单 `matchMedia` 监听与
  单份持久化；消费者注入的 `dispose` 为无操作，避免停掉全应用监听。
- Teleport 浮层脱离 Provider DOM 子树，须把 `teleportProps` 绑定到浮层根节点以继承主题。

## 源码链接

- 组件：`packages/ui/src/config-provider/config-provider.vue`
- 类型：`packages/ui/src/config-provider/types.ts`
- 文案字典：`packages/ui/src/locale/messages.ts`、`packages/ui/src/locale/index.ts`
- 样式：`packages/ui/src/config-provider/style/index.css`
- 示例：`packages/ui/src/config-provider/examples/`
