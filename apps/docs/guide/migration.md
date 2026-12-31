# 从 1.x 迁移

FitUI 2.0 是一次全面重构：Vue Vapor 渲染、深海青设计系统、基础 / AI 双包拆分。
本页是 1.x → 2.0 的权威迁移入口，覆盖计划 16.3 全部映射项与 **43 个原公开导出**的
逐一迁移结果；用例级审计依据为 Q01 迁移矩阵（332 条旧用例全闭环，见
`docs/superpowers/reports/Q01-migration-matrix.md`，仓库内报告），RC.1 已按当前 HEAD 重新核对
43 导出入口与 332 条测试定位（见 `docs/superpowers/reports/RC-migration-audit.md`）。

::: tip 迁移顺序建议
先完成「环境升级」与「包名与导入变更」，再按「组件与 API 映射」逐项替换，
最后用「公开导出覆盖核对表」核对是否有遗漏。可运行的完整示例见
[迁移参考应用](/guide/migration-example)。
:::

## 环境升级

| 项目     | 1.x       | 2.0            |
| -------- | --------- | -------------- |
| 渲染模式 | VDOM      | Vapor          |
| Vue      | 3.x       | `^3.6.0-rc.20` |
| 构建工具 | 任意      | 推荐 Vite 8    |
| Node.js  | 无强制    | 24+            |
| 模块格式 | CJS + ESM | 仅 ESM         |

应用入口须改用 Vapor 应用，组件一律 `<script setup lang="ts" vapor>`：

```ts
// 1.x
import { createApp } from 'vue'
createApp(App).mount('#app')

// 2.0
import { createVaporApp } from 'vue'
createVaporApp(App).mount('#app')
```

Vapor 组件禁用 Options API、`getCurrentInstance()`、`h()`/VNode、JSX 与
`globalProperties`。既有 VDOM 应用的互操作方案见 [Vapor 指南](/guide/vapor)。

::: warning Vue 3.6 预发布说明
Vue 3.6 仍处于预发布阶段，FitUI 2.0 现阶段只交付本地发布候选版本
（版本策略见[更新日志](/changelog/)），正式公开发布由项目负责人另行决定。
:::

## 包名与导入变更

2.0 拆分为两个独立发布、独立版本线的包：

- 基础组件：`@geniusmanyxh/fit-ui`（沿用 1.x 包名，2.0 为主版本升级）
- AI 组件：`@geniusmanyxh/fit-ai`（2.0 新增独立包；1.x 不含 AI 组件）

升级同名基础包（版本策略见[更新日志](/changelog/)）：

```sh
pnpm add @geniusmanyxh/fit-ui
```

需要 AI 组件时另行安装：

```sh
pnpm add @geniusmanyxh/fit-ai
```

导入对照：

```ts
// 1.x：单包 + CJS 仍可用
const { FButton, FModal } = require('@geniusmanyxh/fit-ui')

// 2.0：仅 ESM，按包名与组件子路径导入
import { FitButton } from '@geniusmanyxh/fit-ui/button'
import { FitDialog } from '@geniusmanyxh/fit-ui/dialog'
import { FitAiChat } from '@geniusmanyxh/fit-ai/chat'
```

1.x 也支持包根 ESM 写法：`import { FButton, FModal } from '@geniusmanyxh/fit-ui'`（配合
1.x 样式 `@geniusmanyxh/fit-ui/style.css`）；2.0 根入口命名导入须配合
`import '@geniusmanyxh/fit-ui/style'`，或改用组件子路径按需导入。

消费方式（详见[安装](/guide/installation)与[基础组件安装](/components/installation)）：

- **按需子路径**：`import { FitButton } from '@geniusmanyxh/fit-ui/button'`，
  自动加载公共主题、自身及依赖组件样式（无需再手动引入主题或 `style.css`）。
- **自动导入**：Vite 插件 / `FitUIResolver`（AI 侧 `FitAiResolver`）自动注入
  组件导入，样式随子路径入口自动关联，两侧白名单互相隔离。
- **全量注册**：`@geniusmanyxh/fit-ui/full` 入口（全量注册 + 全量样式）。
- **根入口命名导入**：需显式引入 `import '@geniusmanyxh/fit-ui/style'` 全量样式。
- **主题**：`@geniusmanyxh/fit-ui/theme` 仅公共主题令牌，用于主题定制，不包含组件样式。

## 组件与 API 映射

计划 16.3 权威映射表（14 项）：

| 旧版             | 新版                |
| ---------------- | ------------------- |
| `FButton`        | `FitButton`         |
| `FModal`         | `FitDialog`         |
| `FToolTip`       | `FitTooltip`        |
| `type="primary"` | `color="primary"`   |
| `plain`          | `variant="outline"` |
| `text`           | `variant="text"`    |
| `size="small"`   | `size="sm"`         |
| `size="medium"`  | `size="md"`         |
| `size="large"`   | `size="lg"`         |
| `.f-*`           | `.fit-*`            |
| `--f-*`          | `--fit-*`           |
| 普通 Vue 应用    | Vue 3.6 Vapor 应用  |
| CJS Require      | ESM Import          |
| 手动全局样式     | 组件自动样式关联    |

以下逐项展开代码对照。

### 组件改名：`FButton` → `FitButton`（含全部 43 个导出）

规则：`F*` → `Fit*`。43 个原公开导出逐一结果见下方
[公开导出覆盖核对表](#公开导出覆盖核对表-43-项)。

```vue
<!-- 1.x -->
<FButton type="primary">确定</FButton>

<!-- 2.0 -->
<FitButton color="primary">确定</FitButton>
```

### 特例改名：`FModal` → `FitDialog`

除改名外，显隐控制由 `v-model` 改为 `v-model:open`，新增 `close(reason)` 事件
（close-button / overlay / escape / confirm / cancel 五种），面板具备
`role="dialog"` 与焦点圈定：

```vue
<!-- 1.x -->
<FModal v-model="show" title="标题">内容</FModal>

<!-- 2.0 -->
<FitDialog v-model:open="show" title="标题">内容</FitDialog>
```

### 特例改名：`FToolTip` → `FitTooltip`

除改名外，`position` → `placement`，默认方位 `left` → `top`；`mode`/`zIndex`/
`rawContent` 等移除（暗色经嵌套 `FitConfigProvider` 主题继承，content 仅纯文本）：

```vue
<!-- 1.x -->
<FToolTip content="提示" position="right" />

<!-- 2.0 -->
<FitTooltip content="提示" placement="right" />
```

### 语义色：`type="primary"` → `color="primary"`

FitButton / FitTag / FitBadge 的 `type` 改名 `color`，色值词表统一为
`primary / neutral / success / warning / danger / info`
（`default` → `neutral`、`error` → `danger`、`warn` → `warning`）。
FitAlert / FitResult / FitMessage / FitNotification 保留 `type`/`status` 属性名，
但色值同样改词表：

```vue
<!-- 1.x -->
<FButton type="primary">主按钮</FButton>
<FTag type="default">标签</FTag>
<FAlert type="error" />

<!-- 2.0 -->
<FitButton color="primary">主按钮</FitButton>
<FitTag color="neutral">标签</FitTag>
<FitAlert type="danger" />
```

### 视觉变体：`plain` → `variant="outline"`

`variant` 词表：`solid / outline / soft / ghost / text`。
FitTag 的 `mode`（dark/light/plain）同样并入 `variant`（solid/soft/outline）：

```vue
<!-- 1.x -->
<FButton plain>朴素按钮</FButton>
<FTag mode="dark">标签</FTag>

<!-- 2.0 -->
<FitButton variant="outline">朴素按钮</FitButton>
<FitTag variant="solid">标签</FitTag>
```

### 视觉变体：`text` → `variant="text"`

`link` prop 一并移除，链接态统一走 `variant="text"` 或 `variant="ghost"`：

```vue
<!-- 1.x -->
<FButton text>文字按钮</FButton>
<FButton link>链接按钮</FButton>

<!-- 2.0 -->
<FitButton variant="text">文字按钮</FitButton>
<FitButton variant="ghost">链接按钮</FitButton>
```

### 尺寸词表：`small / medium / large` → `sm / md / lg`

三档对应 28 / 36 / 44px，默认 `md`；FitTag 的 `mini`/`small` 并入 `sm`：

```vue
<!-- 1.x -->
<FButton size="small" />
<FButton size="medium" />
<FButton size="large" />
<FTag size="mini" />

<!-- 2.0 -->
<FitButton size="sm" />
<FitButton size="md" />
<FitButton size="lg" />
<FitTag size="sm" />
```

### 类名前缀：`.f-*` → `.fit-*`

BEM 命名，状态类统一 `is-*`。样式覆盖、测试选择器、事件委托须同步替换：

```css
/* 1.x */
.f-button { … }
.f-table--stripe { … }
.f-pagination--disabled { … }

/* 2.0 */
.fit-button { … }
.fit-table.is-striped { … }
.fit-pagination.is-disabled { … }
```

### CSS 变量前缀：`--f-*` → `--fit-*`

深海青设计令牌，组件只消费语义变量；明暗切换属性由 `[data-theme]` 改为
`[data-fit-theme]`（见 [ConfigProvider 与主题迁移](#configprovider-与主题迁移)）：

```css
/* 1.x */
:root { --f-color-primary: #409eff; }
[data-theme='dark'] { … }

/* 2.0 */
:root { --fit-color-primary: #0e7490; }
[data-fit-theme='dark'] { … }
```

### 普通 Vue 应用 → Vue 3.6 Vapor 应用

见[环境升级](#环境升级)与 [Vapor 指南](/guide/vapor)：`createVaporApp` 入口 +
`<script setup lang="ts" vapor>` 组件；VDOM 互操作经 `createAssetComponent` 等
官方桥接能力（指南内有完整示例）。

### CJS Require → ESM Import

包产物仅 ESM（exports 无 `require` 条件），`require('@geniusmanyxh/fit-ui')` 不可用：

```ts
// 1.x
const { FButton } = require('@geniusmanyxh/fit-ui')

// 2.0
import { FitButton } from '@geniusmanyxh/fit-ui/button'
```

### 手动全局样式 → 组件自动样式关联

不再需要手动引入全量 CSS；组件子路径入口自动关联公共主题、自身及依赖组件样式：

```ts
// 1.x
import '@geniusmanyxh/fit-ui/style.css'

// 2.0：子路径按需，自动加载主题、自身及依赖组件样式
import { FitButton } from '@geniusmanyxh/fit-ui/button'
```

根入口命名导入时需显式引入全量样式：

```ts
import { FitButton } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style'
```

`@geniusmanyxh/fit-ui/theme` 仅包含公共主题令牌，用于主题定制，不包含组件样式。

### 全局反馈 API：Message / Notification / Loading

隐式 `createApp` 挂载改为显式宿主组件 + 队列驱动；入参字段与词表同步更新：

```ts
// 1.x
message({ msg: 'hi', duration: 'notime' })
notify({ title: 't', message: 'm' })
app.directive('loading', FLoading)

// 2.0：Provider 子树内先挂 <FitMessageHost /> / <FitNotificationHost />
const { success } = useMessage()
success({ content: 'hi', duration: 0 }) // 0 = 不自动关闭
const { notify } = useNotification()
notify({ title: 't', content: 'm' })
// Loading 函数指令：业务模板仍写 v-loading="busy"，全屏 v-loading.fullscreen
import { vLoading } from '@geniusmanyxh/fit-ui/loading'
```

`dangerouslyUseHTMLString`/`appendTo`/`zIndex`/`offset` 等移除：content 纯文本
（富文本走 FitMessage 默认插槽）、固定 Teleport body、`nextZIndex()` 统一分配、
同 type+content 经 `grouping` 合并计数。

## 公开导出覆盖核对表（43 项）

1.x `components.ts` 的 43 个公开导出在 2.0 **全部有对应导出并完成改名映射**，无静默移除；
其中 2 个特例改名（FModal→FitDialog、FToolTip→FitTooltip）。表内「改名」仅表示导出名映射，
部分组件伴随破坏性 API 变更（逐项见 R01 清单）；用例级判决（等价 / 改名 / 破坏替代）见
Q01 矩阵 `docs/superpowers/reports/Q01-migration-matrix.md` §一/§二 与 RC.1 重核报告
`docs/superpowers/reports/RC-migration-audit.md`（仓库内报告）。

<div id="r01-export-coverage">

| #   | 旧导出          | 新导出            | 迁移结果              |
| --- | --------------- | ----------------- | --------------------- |
| 1   | FButton         | FitButton         | 改名                  |
| 2   | FButtonGroup    | FitButtonGroup    | 改名                  |
| 3   | FIcon           | FitIcon           | 改名（API 重构）      |
| 4   | FTag            | FitTag            | 改名                  |
| 5   | FBadge          | FitBadge          | 改名                  |
| 6   | FAvatar         | FitAvatar         | 改名                  |
| 7   | FDivider        | FitDivider        | 改名                  |
| 8   | FProgress       | FitProgress       | 改名                  |
| 9   | FInput          | FitInput          | 改名                  |
| 10  | FInputNumber    | FitInputNumber    | 改名                  |
| 11  | FTextarea       | FitTextarea       | 改名                  |
| 12  | FSelect         | FitSelect         | 改名                  |
| 13  | FCheckbox       | FitCheckbox       | 改名                  |
| 14  | FCheckboxGroup  | FitCheckboxGroup  | 改名                  |
| 15  | FRadio          | FitRadio          | 改名                  |
| 16  | FRadioGroup     | FitRadioGroup     | 改名                  |
| 17  | FSwitch         | FitSwitch         | 改名                  |
| 18  | FForm           | FitForm           | 改名                  |
| 19  | FFormItem       | FitFormItem       | 改名                  |
| 20  | FTable          | FitTable          | 改名                  |
| 21  | FCard           | FitCard           | 改名                  |
| 22  | FPagination     | FitPagination     | 改名                  |
| 23  | FEmpty          | FitEmpty          | 改名                  |
| 24  | FSkeleton       | FitSkeleton       | 改名                  |
| 25  | FSkeletonItem   | FitSkeletonItem   | 改名                  |
| 26  | FCodeBlock      | FitCodeBlock      | 改名                  |
| 27  | FMenu           | FitMenu           | 改名                  |
| 28  | FTabs           | FitTabs           | 改名                  |
| 29  | FTabPane        | FitTabPane        | 改名                  |
| 30  | FBreadcrumb     | FitBreadcrumb     | 改名                  |
| 31  | FBreadcrumbItem | FitBreadcrumbItem | 改名                  |
| 32  | FDropdown       | FitDropdown       | 改名                  |
| 33  | FDropdownMenu   | FitDropdownMenu   | 改名                  |
| 34  | FDropdownItem   | FitDropdownItem   | 改名                  |
| 35  | FAlert          | FitAlert          | 改名                  |
| 36  | FMessage        | FitMessage        | 改名（宿主化）        |
| 37  | FNotification   | FitNotification   | 改名（宿主化）        |
| 38  | FLoading        | FitLoading        | 改名（新增 vLoading） |
| 39  | FModal          | FitDialog         | 特例改名              |
| 40  | FDrawer         | FitDrawer         | 改名                  |
| 41  | FPopover        | FitPopover        | 改名                  |
| 42  | FToolTip        | FitTooltip        | 特例改名              |
| 43  | FResult         | FitResult         | 改名                  |

</div>

2.0 新增导出（1.x 无对照）：`FitConfigProvider`、`FitDatePicker`、`FitDateRangePicker`、
`FitTimePicker`、`FitUpload`、`FitSpace`、`FitGrid`、`FitGridItem`、`FitMenuItem`、`FitSubMenu`、
`FitMessageHost`、`useMessage`、`FitNotificationHost`、`useNotification`、`vLoading`、
`registerIcons`、`getRegisteredIcon`；AI 侧 14 个 `FitAi*` 组件与 `FitAiConfigProvider`
（共 15 个组件导出）见 [AI 组件](/ai/)。

## 图标消费方式

1.x 的字符串图标名（`<FIcon icon="search" />`，依赖 UnoCSS preset-icons 类名）
已移除。2.0 图标为结构化数据 `FitIconData = { viewBox, body }`，渲染为内联
`<svg>`，颜色继承 `currentColor`（`color` prop 移除），`spin` 移除（加载动画
统一走 `FitLoading` / 按钮 `loading` spinner）。

**2.0.0 图标数据须自备**（`@fit-internal/icons` 为私有包不发布；公开数据集
是否发布留待 2.0 后 minor 版本决策，见 R01 报告立案）。两种消费方式：

方式一：直接传图标对象（推荐，天然按需）：

```ts
// icons.ts —— 自备图标数据（SVG 内部标记，不含 <svg> 外壳）
import type { FitIconData } from '@geniusmanyxh/fit-ui'

export const checkIcon: FitIconData = {
  viewBox: '0 0 24 24',
  body: '<path d="M9.55 17.05 4.5 12l1.4-1.4 3.65 3.65 8.55-8.55L19.5 7.1z"/>',
}
```

```vue
<script setup lang="ts" vapor>
import { FitIcon } from '@geniusmanyxh/fit-ui/icon'
import { checkIcon } from './icons'
</script>

<template>
  <!-- size 档位 14/16/20/24，默认 16；label 提供可访问名称 -->
  <FitIcon :icon="checkIcon" :size="16" label="完成" />
</template>
```

方式二：显式注册后按名取用（未注册名会告警并渲染空图标）：

```ts
import { registerIcons } from '@geniusmanyxh/fit-ui/icon'
import { checkIcon } from './icons'

registerIcons({ check: checkIcon })
```

```vue
<FitIcon name="check" />
```

其它组件的图标 prop（如 `FitMenuItem` / `FitAlert` 的 `icon` prop）同样接收
`FitIconData` 对象，不再接收字符串图标名；`FitButton` 的 `#icon` 插槽内直接渲染
`<FitIcon :icon="…" />`。

## ConfigProvider 与主题迁移

1.x 的全局配置与 `[data-theme]` 明暗切换统一收敛到 `FitConfigProvider` +
`[data-fit-theme]` 属性驱动：

```vue
<script setup lang="ts" vapor>
import { FitConfigProvider } from '@geniusmanyxh/fit-ui/config-provider'
</script>

<template>
  <FitConfigProvider
    theme="system"
    size="md"
    primary-color="#0e7490"
    locale="zh-CN"
    storage-key="fit-theme"
  >
    <App />
  </FitConfigProvider>
</template>
```

| Prop           | 说明                                                               |
| -------------- | ------------------------------------------------------------------ |
| `theme`        | `light`/`dark` 强制生效；`system` 跟随 OS；未设置继承上层/用户设置 |
| `size`         | 控件尺寸档位 `sm/md/lg`（28/36/44px），默认 `md`，可继承           |
| `primaryColor` | 品牌主色（hex），派生 hover/active 并以 CSS 变量注入子树           |
| `locale`       | 语言标记，默认 `zh-CN`                                             |
| `storageKey`   | 根 Provider 主题持久化 localStorage 键，默认 `fit-theme`           |

- 嵌套 Provider 可局部覆盖（如暗色预览区 `<FitConfigProvider theme="dark">`）。
- 明暗切换详见[暗色模式](/theme/dark-mode)；令牌总表见[设计令牌](/theme/tokens)。
- `useTheme` / `createThemeInitScript` 属内部包 `@fit-internal/composables`，
  **未公开导出**，不作为 2.0 公开 API 承诺。

## 常见迁移错误

1. **组件渲染为空 / 报 Vapor 相关错误**：入口仍用 `createApp`。改
   `createVaporApp`，或按 [Vapor 指南](/guide/vapor)做 VDOM 互操作。
2. **`require is not defined` / 导入失败**：2.0 仅 ESM，改 `import`；
   基础包沿用 `@geniusmanyxh/fit-ui`（1.x 即此包名，2.0 为主版本升级），
   AI 组件改用独立包 `@geniusmanyxh/fit-ai`。
3. **组件无样式 / 令牌缺失**：根入口命名导入未引入全量样式。改用组件子路径
   （自动加载主题、自身及依赖组件样式），或根入口配合
   `import '@geniusmanyxh/fit-ui/style'`；`@geniusmanyxh/fit-ui/theme` 仅提供公共主题令牌。
4. **`type="primary"` 不生效**：FitButton/FitTag/FitBadge 已改名 `color`；
   `error`/`warn`/`default` 色值改 `danger`/`warning`/`neutral`。
5. **`size="large"` 告警或回落默认**：尺寸词表改 `sm/md/lg`。
6. **样式覆盖失效**：选择器仍是 `.f-*` / 变量仍是 `--f-*`。改 `.fit-*`
   （状态类 `is-*`）与 `--fit-*`。
7. **暗色切换失效**：仍设置 `data-theme`。改 `data-fit-theme`，或经
   `FitConfigProvider theme` 驱动。
8. **`<FitIcon name="search" />` 渲染空图标**：name 须先 `registerIcons`
   显式注册；或直接传 `:icon` 对象。字符串图标名 prop 已全面移除。
9. **`useMessage()` 调用后无消息显示**：Provider 子树内未挂
   `<FitMessageHost />`（Notification 同理挂 `<FitNotificationHost />`）。
10. **导入 `FModal` / `FToolTip` 为 undefined**：特例改名 `FitDialog` /
    `FitTooltip`，注意不是 `FitModal` / `FitToolTip`。
11. **消息不自动关闭失效**：`duration: 'notime'` 改 `duration: 0`；
    `msg`/`message` 字段统一改 `content`。

## 已知破坏性变更

全部破坏性变更已逐项编号汇总为 **编号 BC-01 ~ BC-62、有效 61 项**（BC-34 经
订正撤销，编号保留不重排；环境与分发 7 + 全局 API 约定 4 + 组件级 50），
每项附影响组件、旧→新代码对照与来源引用，见
`docs/superpowers/reports/R01-breaking-changes.md`（仓库内报告，不随文档站发布）；
用例级权威判决见 `docs/superpowers/reports/Q01-migration-matrix.md`（332 条）。
RC.1 核对补充：Beta.1/Beta.2 新增组件与能力（B01–B06、C12–C16）未在 R01 中新增
BC 编号；R01 勘误（Select `remote`/`loading` 由 C14 重新提供、`expose sort` 旧行为、
Select 未知值回退等）见 `docs/superpowers/reports/RC-migration-audit.md` §五。

高影响项速览（详情与完整清单见上述报告）：

- **环境**：Vapor 强制（BC-01）、Vue/Node/Vite 门槛（BC-02）、仅 ESM（BC-03）、
  双包拆分（BC-04）、样式自动关联（BC-05）。
- **全局约定**：`F*`→`Fit*` 含特例（BC-08）、尺寸词表（BC-09）、语义色
  （BC-10）、`variant`（BC-11）、`.fit-*`/`--fit-*`（BC-06/07）。
- **组件级**：Button `circle/round/link` 移除（BC-12）、Icon 数据化（BC-14~16）、
  Dialog/Drawer/Popover `v-model:open`（BC-35/36/40）、Dropdown 结构与默认触发
  变更（BC-41/42）、Message/Notification 宿主化（BC-43~46）、Select
  `remoteMethod`/`allowCreate` 等 9 个 props 移除（BC-58；`remote`/`loading` 已由
  C14 以新语义重新提供）、CodeBlock 渲染管线更换（BC-59/60）等。

::: warning 纯移除能力
以下 1.x 能力在 2.0 无等价替代，迁移时需调整交互设计：Button `circle`/`round`、
Icon `spin`、Divider `content` prop、Tabs `border-card` 型与 `tabPosition`、
Select 的 `remoteMethod` 等内置远程请求能力（改使用方受控 `options` + `search`
事件；C14 已新增 `remote`/`loading`/`error`/`retry`/`virtual`/`maxTagCount`）等，
完整列表见报告 §三。
:::
