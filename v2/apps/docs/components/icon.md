# FitIcon 图标

图标用于辅助表达操作与状态。FitIcon 渲染单个 SVG 图标数据对象，颜色继承
`currentColor`，尺寸提供 14 / 16 / 20 / 24 四档；字符串名仅解析显式注册表，
不做自动全量注册，保证 tree-shaking。

## 安装及导入

```ts
import { FitIcon, registerIcons } from '@geniusmanyxh/fit-ui'
// 按需导入单个图标模块（禁止全量默认导入）
import { checkIcon } from '@fit-internal/icons/check'
```

`@fit-internal/icons` 为零依赖纯 SVG 数据模块包（首批 22 个图标，统一 2px 线宽、
`0 0 24 24` viewBox），构建时随公开产物打包。样式随组件按需自动注入；
全量引入时使用 `import '@geniusmanyxh/fit-ui/style'`。

## 基础用法

<DemoFrame demo="core/icon/basic" title="尺寸与可访问名称" />

演示框由 DemoFrame 提供：同步更新的示例源码、一键复制、独立打开 Playground；
明暗模式跟随文档站主题切换，独立打开时可经 URL `?theme=light|dark` 指定。

```vue
<script setup lang="ts" vapor>
import { FitIcon } from '@geniusmanyxh/fit-ui'
import { checkIcon } from '@fit-internal/icons/check'
</script>

<template>
  <!-- 装饰性：aria-hidden -->
  <FitIcon :icon="checkIcon" :size="16" />
  <!-- 语义性：role=img + aria-label -->
  <FitIcon :icon="checkIcon" :size="20" label="完成" />
</template>
```

## 字符串名与显式注册表

```ts
import { registerIcons } from '@geniusmanyxh/fit-ui'
import { searchIcon } from '@fit-internal/icons/search'

registerIcons({ search: searchIcon })
```

```vue
<FitIcon name="search" label="搜索" />
```

未注册的名字会触发开发期告警并渲染空图标，不会静默回退到全量图标集。

## 实时 Props 调试

<DemoPanel
  demo="core/icon/basic"
  :controls="[
    { key: 'size', label: '尺寸', type: 'select', default: 16, options: [
      { label: '14', value: 14 }, { label: '16', value: 16 },
      { label: '20', value: 20 }, { label: '24', value: 24 }] },
    { key: 'label', label: '可访问名称', type: 'text', default: '' },
  ]"
/>

## Props

| 属性  | 说明                                 | 类型                   | 默认值 |
| ----- | ------------------------------------ | ---------------------- | ------ |
| icon  | 图标数据对象（优先于 name）          | `FitIconData`          | —      |
| name  | 已注册图标名（须先 `registerIcons`） | `string`               | —      |
| size  | 尺寸档位                             | `14 \| 16 \| 20 \| 24` | `16`   |
| label | 可访问名称；缺省视为装饰性           | `string`               | —      |

`FitIconData` 结构：`{ viewBox: string; body: string }`，`body` 为不含 `<svg>`
外壳的内部标记，渲染前经白名单清洗（仅保留安全 SVG 标签与属性）。

## Events

无。

## Slots

无。

## Exposes

无。辅助函数经包入口导出：

| 函数                      | 说明                                            |
| ------------------------- | ----------------------------------------------- |
| `registerIcons(icons)`    | 批量注册：`registerIcons({ check: checkIcon })` |
| `getRegisteredIcon(name)` | 按名取回；未注册返回 `undefined` 并告警         |

## CSS Variables

| 变量                                         | 用途                            |
| -------------------------------------------- | ------------------------------- |
| `--fit-icon-size-14` / `-16` / `-20` / `-24` | 四档尺寸（经 `data-size` 映射） |

颜色不设组件变量，直接继承 `currentColor`。

## 无障碍

- 提供 `label` 时：`role="img"` + `aria-label`，屏幕阅读器可读。
- 缺省 `label` 时视为装饰性：`aria-hidden="true"`。
- 所有图标 `focusable="false"`，不进入 Tab 序列；可点击图标应由按钮承载，
  并为按钮提供可访问名称。

## Vue 3.6 Vapor 使用说明

- 纯 Vapor SFC，应用须使用 `createVaporApp()`；不使用 `h()` / VNode。
- 图标 body 经白名单清洗后渲染，禁止传入未经处理的外部 HTML。
- Vapor 模板 ref 在 post-render 队列写入，组件内部以同步 flush 的
  `watchEffect` 保证首帧即渲染图标（实现细节，使用方无感知）。

## 源码链接

- 组件：`v2/packages/ui/src/icon/icon.vue`
- 注册表：`v2/packages/ui/src/icon/registry.ts`
- 类型：`v2/packages/ui/src/icon/types.ts`
- 样式：`v2/packages/ui/src/icon/style/index.css`
- 图标数据：`v2/packages/icons/src/icons/`
